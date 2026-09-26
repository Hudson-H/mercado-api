export class InsufficientLotQuantityError extends Error {
  constructor(public readonly inventoryId: string) {
    super(`O lote ${inventoryId} não tem saldo suficiente.`);
    this.name = 'InsufficientLotQuantityError';
  }
}
