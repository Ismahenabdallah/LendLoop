export function SkeletonCard() {
    return (
        <div className="card p-5 flex flex-col gap-3">
            <div className="skeleton h-5 w-2/3" />
            <div className="skeleton h-5 w-1/3 rounded-full" />
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-4/5" />
        </div>
    );
}