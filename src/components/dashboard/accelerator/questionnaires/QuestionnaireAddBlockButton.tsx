import { Plus } from "lucide-react";

type InsertBlockType = "question" | "document" | "request" | "section";

const OPTIONS: ReadonlyArray<{
  type: InsertBlockType;
  label: string;
  description: string;
}> = [
  { type: "question", label: "Question", description: "Primitive question block" },
  { type: "document", label: "Document", description: "Inline upload block" },
  { type: "request", label: "Request", description: "Embedded request mini-form" },
  { type: "section", label: "Section", description: "New section after this one" },
];

export function QuestionnaireAddBlockButton(props: {
  onSelect: (type: InsertBlockType) => void;
}) {
  return (
    <details className="add-menu">
      <summary className="add-pill-btn">
        <Plus size={10} />
        Add
      </summary>
      <div className="add-menu-popover">
        {OPTIONS.map((option) => (
          <button
            key={option.type}
            className="add-menu-item"
            type="button"
            onClick={(event) => {
              props.onSelect(option.type);
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
          >
            <span className="add-menu-label">{option.label}</span>
            <span className="add-menu-description">{option.description}</span>
          </button>
        ))}
      </div>
    </details>
  );
}
