export class LastActiveRoleHolderError extends Error {
  constructor(public readonly roleId: string) {
    super(`O usuário é o último ativo com a role ${roleId}.`);
    this.name = 'LastActiveRoleHolderError';
  }
}
