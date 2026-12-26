type EmptyStateProps = {
  onAdd: () => void;
  onUseStarterSet: () => void;
};

export function EmptyState({ onAdd, onUseStarterSet }: EmptyStateProps) {
  return (
    <section
      className="rounded-3xl border border-dashed border-stone-300 bg-[#fffdf8] px-6 py-10 text-center"
      data-testid="empty-state"
    >
      <h2 className="text-2xl font-semibold text-stone-900">
        No exercises yet
      </h2>
      <p className="mx-auto mt-3 max-w-sm text-stone-600">
        Add the movements you want to track. Nothing is saved until you choose
        to add it.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <button
          type="button"
          data-testid="empty-add-exercise"
          className="min-h-12 rounded-2xl bg-teal-800 px-5 text-base font-semibold text-teal-50 hover:bg-teal-900"
          onClick={onAdd}
        >
          Add exercise
        </button>
        <button
          type="button"
          data-testid="use-starter-set"
          className="min-h-12 rounded-2xl border border-stone-300 bg-white px-5 text-base font-semibold text-stone-800 hover:bg-stone-50"
          onClick={onUseStarterSet}
        >
          Use starter set
        </button>
      </div>
    </section>
  );
}
