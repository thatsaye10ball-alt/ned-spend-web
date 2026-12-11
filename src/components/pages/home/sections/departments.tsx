import { Container } from "@/components/ui/container";
import { SectionHead } from "@/components/commerce/section-head";
import { DepartmentTiles } from "@/components/commerce/department-tiles";

/**
 * @ployComponent
 * @ployComponentId home-departments
 * @ployComponentType section
 * @ployComponentDescription "Popular departments" strip: nine round department image shortcuts with a link to the full directory.
 * @ployComponentTags homepage departments
 * @ployComponentStatus stable
 */
export function HomeDepartments({ title = "Popular departments" }: { title?: string }) {
  return (
    <section className="home-departments mt-16">
      <Container>
        <SectionHead title={title} href="/departments" linkLabel="All departments" />
        <DepartmentTiles layout="row" />
      </Container>
    </section>
  );
}
