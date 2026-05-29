export default function Button({ children, onClick, disabled, type = 'button', ...props }) {
    return (
        <button type={type} onClick={onClick} disabled={disabled} {...props}>
            {children}
        </button>
    );
}