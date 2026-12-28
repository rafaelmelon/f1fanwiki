import { LoaderCircle } from "lucide-react";

export default function Loader() {
  return (
    <div role="status" aria-label="Loading" className="flex justify-center py-20">
      <LoaderCircle className="size-8 animate-spin text-primary" />
    </div>
  );
}
