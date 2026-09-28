export type EmployeeInformationProps = {
  id?: string;
  name: string;
  phone: string;
  birthDate: Date;
  hireDate: Date;
  terminationDate?: Date | null;
};

export class EmployeeInformation {
  public readonly id?: string;
  public name: string;
  public phone: string;
  public birthDate: Date;
  public hireDate: Date;
  public terminationDate: Date | null;

  constructor(props: EmployeeInformationProps) {
    this.id = props.id ?? undefined;
    this.name = props.name;
    this.phone = props.phone;
    this.birthDate = props.birthDate;
    this.hireDate = props.hireDate;
    this.terminationDate = props.terminationDate ?? null;
  }
}
