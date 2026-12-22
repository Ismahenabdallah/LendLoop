export function EmptyState({ icon, title, subtitle, action }: {
    icon: string; title: string; subtitle?: string; action?: React.ReactNode;
}) {
    return (
        <div className="text-center py-16 px-4 animate-fade-in-up">
            <div className="text-4xl mb-3">{icon}</div>
            <h3 className="font-semibold text-slate-700">{title}</h3>
            {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}