export type RoleProps = {
  id?: string;
  name: string;
  description: string;
};

export class Role {
  public readonly id?: string;
  public name: string;
  public description: string;

  constructor(props: RoleProps) {
    this.id = props.id ?? undefined;
    this.name = props.name;
    this.description = props.description;
  }
}
