import { cn } from "cn";
import { Link, type LinkProps } from "react-router-dom";

/** Link inside a table or text: looks like the text around it until hovered. */
export default function TextLink({ className, ...props }: LinkProps) {
  return <Link className={cn("transition-colors hover:text-primary", className)} {...props} />;
}
