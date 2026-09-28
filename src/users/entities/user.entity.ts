import { EmployeeInformation } from './employee-information.entity';

export type UserProps = {
  id?: string;
  username: string;
  email: string;
  password: string;
  deletedAt?: Date | null;
  employeeInformation?: EmployeeInformation | null;
};

export class User {
  public readonly id?: string;
  public username: string;
  public email: string;
  public password: string;
  public deletedAt: Date | null;
  public employeeInformation: EmployeeInformation | null;

  constructor(props: UserProps) {
    this.id = props.id ?? undefined;
    this.username = props.username;
    this.email = props.email;
    this.password = props.password;
    this.deletedAt = props.deletedAt ?? null;
    this.employeeInformation = props.employeeInformation ?? null;
  }
}
