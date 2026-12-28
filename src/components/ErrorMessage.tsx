import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function ErrorMessage({ message }: { message: string }) {
  return (
    <Alert variant="destructive" className="mb-6">
      <CircleAlert />
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
