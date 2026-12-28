import { useState, type ReactNode } from "react";
import DriverLabels from "@/components/DriverLabels";
import ErrorMessage from "@/components/ErrorMessage";
import FilterSelect, { ALL } from "@/components/FilterSelect";
import Pagination from "@/components/Pagination";
import PinButton from "@/components/PinButton";
import SearchInput from "@/components/SearchInput";
import SortableHeader from "@/components/SortableHeader";
import TableSkeleton from "@/components/TableSkeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePageTitle } from "@/lib/usePageTitle";
import type { SortDir } from "@/lib/useSort";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-3">{children}</CardContent>
    </Card>
  );
}

/** Every kit piece on one page. Development only (/dev/ui). */
export default function KitPreview() {
  usePageTitle("Kit");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(2);
  const [dir, setDir] = useState<SortDir>("asc");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Component kit</h1>

      <Section title="Buttons">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="link">Link</Button>
        <Button disabled>Disabled</Button>
        <PinButton
          driver={{ driverId: "kit", givenName: "Kit", familyName: "Demo", nationality: "-" }}
        />
      </Section>

      <Section title="Badges">
        <Badge>Default</Badge>
        <Badge variant="secondary">Secondary</Badge>
        <Badge variant="outline">Outline</Badge>
        <DriverLabels driverId="max_verstappen" isActive wins={76} />
      </Section>

      <Section title="Search and filters">
        <div className="w-full">
          <SearchInput label="Search" placeholder="Search..." value={search} onChange={setSearch} />
        </div>
        <FilterSelect
          label="Status"
          allLabel="All Status"
          value={status}
          options={[{ value: "active", label: "Active Drivers" }]}
          onChange={setStatus}
        />
      </Section>

      <Section title="Tabs">
        <Tabs defaultValue="race">
          <TabsList>
            <TabsTrigger value="race">Race</TabsTrigger>
            <TabsTrigger value="qualifying">Qualifying</TabsTrigger>
            <TabsTrigger value="pitstops">Pit Stops</TabsTrigger>
          </TabsList>
          <TabsContent value="race">Race results</TabsContent>
          <TabsContent value="qualifying">Qualifying results</TabsContent>
          <TabsContent value="pitstops">Pit stops</TabsContent>
        </Tabs>
      </Section>

      <Section title="Table">
        <Table>
          <TableHeader>
            <TableRow>
              <SortableHeader
                label="Driver"
                active
                dir={dir}
                onSort={() => setDir(dir === "asc" ? "desc" : "asc")}
              />
              <SortableHeader label="Points" active={false} dir="asc" onSort={() => {}} align="right" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>Andrea Kimi Antonelli</TableCell>
              <TableCell className="text-right tabular-nums">442</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <div className="w-full">
          <Pagination page={page} totalPages={3} onChange={setPage} />
        </div>
      </Section>

      <Section title="Loading and errors">
        <div className="w-full space-y-6">
          <TableSkeleton rows={3} />
          <ErrorMessage message="The F1 data service is busy. Please try again in a minute." />
        </div>
      </Section>
    </div>
  );
}
