export interface Sort {
  id: string;
  desc: boolean;
}

/** Sorting for narrow screens, which have no column headings to press. */
export function SortMenu({
  columns,
  sort,
  onChange,
}: {
  columns: { id: string; header: string }[];
  sort: Sort;
  onChange: (sort: Sort) => void;
}) {
  return (
    <label className="sort-menu">
      Sort by
      <select
        value={`${sort.id}:${sort.desc ? "desc" : "asc"}`}
        onChange={(event) => {
          const [id = sort.id, direction] = event.target.value.split(":");
          onChange({ id, desc: direction === "desc" });
        }}
      >
        {columns.map((column) => [
          <option key={`${column.id}:asc`} value={`${column.id}:asc`}>
            {column.header}, low to high
          </option>,
          <option key={`${column.id}:desc`} value={`${column.id}:desc`}>
            {column.header}, high to low
          </option>,
        ])}
      </select>
    </label>
  );
}
