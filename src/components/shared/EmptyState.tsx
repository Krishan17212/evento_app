import { Ticket } from "lucide-react";

const EmptyState = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => {
  return (
    <div className="surface flex flex-col items-center px-5 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-[20px] bg-primary/12 text-primary">
        <Ticket className="size-7" />
      </span>
      <h3 className="mt-4 text-xl font-bold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">{text}</p>
      {children && <div className="mt-5">{children}</div>}
    </div>
  );
};

export default EmptyState;
