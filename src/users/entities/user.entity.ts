export type UserProps = {
  id?: string;
  username: string;
  email: string;
  password: string;
  deletedAt?: Date | null;
};

export class User {
  public readonly id?: string;
  public username: string;
  public email: string;
  public password: string;
  public deletedAt: Date | null;

  constructor(props: UserProps) {
    this.id = props.id ?? undefined;
    this.username = props.username;
    this.email = props.email;
    this.password = props.password;
    this.deletedAt = props.deletedAt ?? null;
  }
}
