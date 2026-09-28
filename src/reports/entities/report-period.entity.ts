export type ReportPeriodProps = {
  from: Date;
  to: Date;
};

export class ReportPeriod {
  public from: Date;
  public to: Date;

  constructor(props: ReportPeriodProps) {
    this.from = props.from;
    this.to = props.to;
  }
}
