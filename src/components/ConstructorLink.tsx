import TextLink from "@/components/TextLink";
import type { Constructor } from "@/lib/types";

type Team = Pick<Constructor, "constructorId" | "name">;

export default function ConstructorLink({ team }: { team: Team }) {
  return <TextLink to={`/constructor/${team.constructorId}`}>{team.name}</TextLink>;
}
