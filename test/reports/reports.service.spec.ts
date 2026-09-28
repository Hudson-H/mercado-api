import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ReportPeriod } from '../../src/reports/entities/report-period.entity';
import { ReportsService } from '../../src/reports/reports.service';
import { ReportRepository } from '../../src/reports/repositories/reports.repository';
import { REPORTS_REPOSITORY } from '../../src/reports/repositories/reports.repository.token';
import { ProductSalesTotals } from '../../src/reports/types/report.types';

describe('ReportsService', () => {
  let service: ReportsService;
  let reportRepository: jest.Mocked<ReportRepository>;

  const september = new ReportPeriod({
    from: new Date('2026-09-01'),
    to: new Date('2026-09-30'),
  });

  const septemberRange = {
    gte: new Date('2026-09-01T00:00:00.000Z'),
    lt: new Date('2026-10-01T00:00:00.000Z'),
  };

  const productTotals = (
    productId: string,
    quantity: number,
    totalRevenue: number,
  ): ProductSalesTotals => ({
    productId,
    name: productId,
    type: 'FOOD',
    quantity,
    totalRevenue,
  });

  beforeEach(async () => {
    reportRepository = {
      getSalesTotals: jest.fn(),
      getManySalesTotalsByPeriod: jest.fn(),
      getManyProductSalesTotals: jest.fn(),
      getManyProductTypeSalesTotals: jest.fn(),
      getManySellerSalesTotals: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: REPORTS_REPOSITORY, useValue: reportRepository },
      ],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getSalesSummary', () => {
    it('calcula o ticket médio do período e de cada ponto da série', async () => {
      reportRepository.getSalesTotals.mockResolvedValue({
        totalRevenue: 100,
        salesCount: 3,
      });
      reportRepository.getManySalesTotalsByPeriod.mockResolvedValue([
        {
          period: new Date('2026-09-01T00:00:00.000Z'),
          totalRevenue: 60,
          salesCount: 2,
        },
        {
          period: new Date('2026-09-02T00:00:00.000Z'),
          totalRevenue: 40,
          salesCount: 1,
        },
      ]);

      const result = await service.getSalesSummary(september, 'day');

      expect(result).toEqual({
        totalRevenue: 100,
        salesCount: 3,
        averageTicket: 33.33,
        series: [
          {
            period: '2026-09-01',
            totalRevenue: 60,
            salesCount: 2,
            averageTicket: 30,
          },
          {
            period: '2026-09-02',
            totalRevenue: 40,
            salesCount: 1,
            averageTicket: 40,
          },
        ],
      });
    });

    it('agrupa por mês e considera o período do início de from ao fim de to', async () => {
      reportRepository.getSalesTotals.mockResolvedValue({
        totalRevenue: 10,
        salesCount: 1,
      });
      reportRepository.getManySalesTotalsByPeriod.mockResolvedValue([
        {
          period: new Date('2026-09-01T00:00:00.000Z'),
          totalRevenue: 10,
          salesCount: 1,
        },
      ]);

      const result = await service.getSalesSummary(september, 'month');

      expect(result.series[0].period).toBe('2026-09');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(reportRepository.getManySalesTotalsByPeriod).toHaveBeenCalledWith(
        septemberRange,
        'month',
      );
    });

    it('devolve zeros quando não há vendas', async () => {
      reportRepository.getSalesTotals.mockResolvedValue({
        totalRevenue: 0,
        salesCount: 0,
      });
      reportRepository.getManySalesTotalsByPeriod.mockResolvedValue([]);

      const result = await service.getSalesSummary(september);

      expect(result).toEqual({
        totalRevenue: 0,
        salesCount: 0,
        averageTicket: 0,
        series: [],
      });
    });

    it('lança BadRequestException quando from > to', async () => {
      const inverted = new ReportPeriod({
        from: new Date('2026-09-30'),
        to: new Date('2026-09-01'),
      });

      await expect(service.getSalesSummary(inverted)).rejects.toThrow(
        BadRequestException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(reportRepository.getSalesTotals).not.toHaveBeenCalled();
    });

    it('aceita from igual a to', async () => {
      reportRepository.getSalesTotals.mockResolvedValue({
        totalRevenue: 0,
        salesCount: 0,
      });
      reportRepository.getManySalesTotalsByPeriod.mockResolvedValue([]);

      const sameDay = new ReportPeriod({
        from: new Date('2026-09-10'),
        to: new Date('2026-09-10'),
      });

      await service.getSalesSummary(sameDay);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(reportRepository.getSalesTotals).toHaveBeenCalledWith({
        gte: new Date('2026-09-10T00:00:00.000Z'),
        lt: new Date('2026-09-11T00:00:00.000Z'),
      });
    });
  });

  describe('getSalesByProduct', () => {
    it('ordena do mais vendido para o menos', async () => {
      reportRepository.getManyProductSalesTotals.mockResolvedValue([
        productTotals('feijao', 5, 40),
        productTotals('arroz', 12, 300),
        productTotals('bala', 5, 1),
      ]);

      const result = await service.getSalesByProduct(september);

      expect(result.map(({ productId }) => productId)).toEqual([
        'arroz',
        'feijao',
        'bala',
      ]);
    });

    it('aplica limit', async () => {
      reportRepository.getManyProductSalesTotals.mockResolvedValue([
        productTotals('feijao', 5, 40),
        productTotals('arroz', 12, 300),
        productTotals('bala', 1, 0.1),
      ]);

      const result = await service.getSalesByProduct(september, { limit: 2 });

      expect(result.map(({ productId }) => productId)).toEqual([
        'arroz',
        'feijao',
      ]);
    });

    it('repassa o filtro de tipo ao repositório', async () => {
      reportRepository.getManyProductSalesTotals.mockResolvedValue([]);

      await service.getSalesByProduct(september, { type: 'BEVERAGE' });

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(reportRepository.getManyProductSalesTotals).toHaveBeenCalledWith(
        septemberRange,
        'BEVERAGE',
      );
    });

    it('devolve lista vazia sem vendas', async () => {
      reportRepository.getManyProductSalesTotals.mockResolvedValue([]);

      await expect(service.getSalesByProduct(september)).resolves.toEqual([]);
    });
  });

  describe('getSalesByType', () => {
    it('ordena os tipos do mais vendido para o menos', async () => {
      reportRepository.getManyProductTypeSalesTotals.mockResolvedValue([
        { type: 'CLEANING', quantity: 3, totalRevenue: 30 },
        { type: 'FOOD', quantity: 20, totalRevenue: 200 },
      ]);

      const result = await service.getSalesByType(september);

      expect(result.map(({ type }) => type)).toEqual(['FOOD', 'CLEANING']);
    });

    it('devolve lista vazia sem vendas', async () => {
      reportRepository.getManyProductTypeSalesTotals.mockResolvedValue([]);

      await expect(service.getSalesByType(september)).resolves.toEqual([]);
    });
  });

  describe('getSalesBySeller', () => {
    it('calcula o ticket médio por vendedor', async () => {
      reportRepository.getManySellerSalesTotals.mockResolvedValue([
        {
          userId: 'ana-id',
          username: 'ana',
          deletedAt: null,
          salesCount: 4,
          totalRevenue: 100,
        },
        {
          userId: 'bruno-id',
          username: 'bruno',
          deletedAt: null,
          salesCount: 3,
          totalRevenue: 10,
        },
      ]);

      const result = await service.getSalesBySeller(september);

      expect(result).toEqual([
        expect.objectContaining({ userId: 'ana-id', averageTicket: 25 }),
        expect.objectContaining({ userId: 'bruno-id', averageTicket: 3.33 }),
      ]);
    });

    it('inclui vendedor inativo', async () => {
      const deletedAt = new Date('2026-09-15T12:00:00Z');
      reportRepository.getManySellerSalesTotals.mockResolvedValue([
        {
          userId: 'inactive-id',
          username: 'inativo',
          deletedAt,
          salesCount: 1,
          totalRevenue: 50,
        },
      ]);

      const result = await service.getSalesBySeller(september);

      expect(result).toEqual([
        expect.objectContaining({ userId: 'inactive-id', deletedAt }),
      ]);
    });

    it('devolve lista vazia sem vendas', async () => {
      reportRepository.getManySellerSalesTotals.mockResolvedValue([]);

      await expect(service.getSalesBySeller(september)).resolves.toEqual([]);
    });
  });
});
