export default function ChecklistItem({ item, checked, onToggle }) {
    return (
        <div className="checklist-item">
            <label htmlFor={`item-${item.name}`}>{item.name}</label>
            <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(item.name)}
                id={`item-${item.name}`}
            />
        </div>
    );
}