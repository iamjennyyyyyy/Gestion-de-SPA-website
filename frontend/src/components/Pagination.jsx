function windowPages(page, total) {
    const nums = [...new Set([1, total, page - 1, page, page + 1])]
        .filter((n) => n >= 1 && n <= total)
        .sort((a, b) => a - b)
        const out = []
        nums.forEach((n, i) => {
        if (i > 0 && n - nums[i - 1] > 1) out.push(`gap-${n}`)
        out.push(n)
        })
        return out
    }
    
    export default function Pagination({ meta, onPage }) {
        if (!meta || (meta.totalPages <= 1 && meta.page <= 1)) return null
        const { page, totalPages, total, limit } = meta
        const from = total === 0 ? 0 : (page - 1) * limit + 1
        const to = Math.min(page * limit, total)
        const btn =
        'min-w-8 h-8 px-2 text-xs font-medium rounded-lg border border-line bg-white text-muted ' +
        'hover:text-brand hover:bg-brand-50 disabled:opacity-40 disabled:pointer-events-none'
    
        return (
        <nav aria-label="Paginación"
            className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
            <p className="text-xs text-muted">Mostrando {from}–{to} de {total}</p>
            <div className="flex items-center gap-1">
            <button className={btn} disabled={page <= 1}
                onClick={() => onPage(Math.min(page - 1, totalPages))} aria-label="Página anterior">
                <i className="fa-solid fa-chevron-left" />
            </button>
            {windowPages(page, totalPages).map((p) =>
                typeof p === 'string' ? (
                <span key={p} className="px-1 text-xs text-muted">…</span>
                ) : (
                <button key={p} onClick={() => onPage(p)} aria-current={p === page ? 'page' : undefined}
                    className={p === page ? 'min-w-8 h-8 px-2 text-xs font-semibold rounded-lg bg-brand text-white' : btn}>
                    {p}
                </button>
                ),
            )}
            <button className={btn} disabled={page >= totalPages}
                onClick={() => onPage(page + 1)} aria-label="Página siguiente">
                <i className="fa-solid fa-chevron-right" />
            </button>
            </div>
        </nav>
        )
    }