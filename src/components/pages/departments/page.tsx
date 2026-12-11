import { products } from "@/lib/catalog";
import { Container } from "@/components/ui/container";
import { StoreShell } from "@/components/layout/store-shell";
import { Breadcrumbs } from "@/components/commerce/breadcrumbs";
import { DepartmentTiles } from "@/components/commerce/department-tiles";

/**
 * @ployComponent
 * @ployComponentId departments-page
 * @ployComponentType page
 * @ployComponentDescription All-departments directory at /departments: breadcrumb, heading with total product count, then the large department grid with sub-category links.
 * @ployComponentTags page departments
 * @ployComponentStatus stable
 */
export function DepartmentsPage() {
  return (
    <StoreShell activeTab="departments">
      <Container className="departments-page py-8 md:py-12">
        <Breadcrumbs items={[{ label: "All departments" }]} />
        <div className="mt-5 mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading typography-heading text-4xl md:text-6xl">All departments</h1>
            <p className="mt-3 max-w-xl text-lg text-ploy-text-secondary">
              {products.length} demo products across home, pet, car, tech, style and more.
            </p>
          </div>
        </div>
        <DepartmentTiles layout="grid" />
      </Container>
    </StoreShell>
  );
}
