import type { ReactNode } from "react";
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from "react-aria-components";

interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export function Tabs({ label, items }: { label: string; items: TabItem[] }) {
  return (
    <AriaTabs className="grid gap-4">
      <TabList aria-label={label} className="flex flex-wrap gap-x-2 border-b-2 border-border">
        {items.map(({ id, label: tabLabel }) => (
          <Tab
            key={id}
            id={id}
            className="-mb-0.5 flex min-h-12 cursor-pointer items-center border-b-4 border-transparent px-4 font-semibold text-text-muted data-selected:border-brand data-selected:text-text"
          >
            {tabLabel}
          </Tab>
        ))}
      </TabList>
      {items.map(({ id, content }) => (
        <TabPanel key={id} id={id}>
          {content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
}
