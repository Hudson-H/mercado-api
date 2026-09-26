import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Product } from '../../src/products/entities/product.entity';
import { ProductsService } from '../../src/products/products.service';
import { ProductRepository } from '../../src/products/repositories/products.repository';
import { PRODUCTS_REPOSITORY } from '../../src/products/repositories/products.repository.token';

describe('ProductsService', () => {
  let service: ProductsService;
  let productRepository: jest.Mocked<ProductRepository>;

  const existingProduct = () =>
    new Product({
      id: 'product-id',
      name: 'Arroz',
      price: 25.9,
      type: 'FOOD',
    });

  const deletedProduct = () =>
    new Product({
      id: 'deleted-product-id',
      name: 'Sabonete',
      price: 3.5,
      type: 'HYGIENE',
      deletedAt: new Date('2026-09-01T12:00:00Z'),
    });

  beforeEach(async () => {
    productRepository = {
      getOneProductById: jest.fn(),
      getOneProductStockById: jest.fn(),
      getManyProductsPaginated: jest.fn(),
      createProduct: jest.fn(),
      updateProduct: jest.fn(),
      deleteProduct: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: PRODUCTS_REPOSITORY, useValue: productRepository },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createProduct', () => {
    it('cria o produto repassando os campos ao repositório', async () => {
      const product = new Product({ name: 'Arroz', price: 25.9, type: 'FOOD' });
      productRepository.createProduct.mockResolvedValue(existingProduct());

      const createdProduct = await service.createProduct(product);

      expect(createdProduct.id).toBe('product-id');
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.createProduct).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Arroz', price: 25.9, type: 'FOOD' }),
      );
    });

    it('permite dois produtos com o mesmo nome', async () => {
      productRepository.createProduct.mockImplementation((product) =>
        Promise.resolve(product),
      );

      await service.createProduct(
        new Product({ name: 'Arroz', price: 25.9, type: 'FOOD' }),
      );
      await service.createProduct(
        new Product({ name: 'Arroz', price: 19.9, type: 'FOOD' }),
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.createProduct).toHaveBeenCalledTimes(2);
    });
  });

  describe('listProducts', () => {
    it('repassa os filtros ao repositório', async () => {
      productRepository.getManyProductsPaginated.mockResolvedValue([]);

      await service.listProducts(
        5,
        { type: 'FOOD', name: 'arroz', includeInactive: true },
        'cursor-id',
      );

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.getManyProductsPaginated).toHaveBeenCalledWith(
        5,
        { type: 'FOOD', name: 'arroz', includeInactive: true },
        'cursor-id',
      );
    });

    it('não inclui produtos excluídos por padrão', async () => {
      productRepository.getManyProductsPaginated.mockResolvedValue([]);

      await service.listProducts(10);

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.getManyProductsPaginated).toHaveBeenCalledWith(
        10,
        { includeInactive: false },
        undefined,
      );
    });

    it('devolve nextCursor nulo na última página', async () => {
      productRepository.getManyProductsPaginated.mockResolvedValue([
        existingProduct(),
      ]);

      const result = await service.listProducts(2);

      expect(result.data).toHaveLength(1);
      expect(result.nextCursor).toBeNull();
    });

    it('devolve apenas os itens da página e o cursor do último deles', async () => {
      productRepository.getManyProductsPaginated.mockResolvedValue([
        new Product({ id: 'product-1', name: 'A', price: 1, type: 'FOOD' }),
        new Product({ id: 'product-2', name: 'B', price: 1, type: 'FOOD' }),
        new Product({ id: 'product-3', name: 'C', price: 1, type: 'FOOD' }),
      ]);

      const result = await service.listProducts(2);

      expect(result.data).toHaveLength(2);
      expect(result.nextCursor).toBe('product-2');
    });
  });

  describe('getProduct', () => {
    it('devolve o produto com o saldo em estoque', async () => {
      productRepository.getOneProductById.mockResolvedValue(existingProduct());
      productRepository.getOneProductStockById.mockResolvedValue(42);

      const product = await service.getProduct('product-id');

      expect(product).toEqual(
        expect.objectContaining({ id: 'product-id', stock: 42 }),
      );
    });

    it('devolve o produto excluído com deletedAt', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct());
      productRepository.getOneProductStockById.mockResolvedValue(0);

      const product = await service.getProduct('deleted-product-id');

      expect(product.deletedAt).toEqual(new Date('2026-09-01T12:00:00Z'));
    });

    it('lança NotFoundException quando o produto não existe', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(service.getProduct('id-inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateProduct', () => {
    it('atualiza apenas os campos informados', async () => {
      productRepository.getOneProductById.mockResolvedValue(existingProduct());
      productRepository.updateProduct.mockImplementation((product) =>
        Promise.resolve(product),
      );

      const updatedProduct = await service.updateProduct('product-id', {
        price: 29.9,
      });

      expect(updatedProduct).toEqual(
        expect.objectContaining({
          id: 'product-id',
          name: 'Arroz',
          price: 29.9,
          type: 'FOOD',
        }),
      );
    });

    it('lança NotFoundException quando o produto não existe', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(
        service.updateProduct('id-inexistente', { price: 10 }),
      ).rejects.toThrow(NotFoundException);
    });

    it('lança ConflictException ao alterar produto excluído', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct());

      await expect(
        service.updateProduct('deleted-product-id', { price: 10 }),
      ).rejects.toThrow(ConflictException);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.updateProduct).not.toHaveBeenCalled();
    });
  });

  describe('deleteProduct', () => {
    it('preenche deletedAt sem apagar o registro', async () => {
      productRepository.getOneProductById.mockResolvedValue(existingProduct());

      await service.deleteProduct('product-id');

      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.deleteProduct).toHaveBeenCalledWith(
        'product-id',
        expect.any(Date),
      );
    });

    it('lança NotFoundException quando o produto não existe', async () => {
      productRepository.getOneProductById.mockResolvedValue(null);

      await expect(service.deleteProduct('id-inexistente')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('lança ConflictException quando o produto já foi excluído', async () => {
      productRepository.getOneProductById.mockResolvedValue(deletedProduct());

      await expect(service.deleteProduct('deleted-product-id')).rejects.toThrow(
        ConflictException,
      );
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(productRepository.deleteProduct).not.toHaveBeenCalled();
    });
  });
});
