import React from 'react';

export const TAGS = ['All', 'Frontend', 'Backend', 'Fullstack', 'Web3', 'DevOps', 'Design', 'Mobile', 'Data Science', 'Other'];

interface TagFilterProps {
    activeFilter: string;
    onFilterChange: (tag: string) => void;
}

export const TagFilter = ({ activeFilter, onFilterChange }: TagFilterProps) => {
    return (
        <div className="flex flex-wrap items-center gap-2 mb-8 bg-card/40 p-1.5 rounded-2.5xl border border-border/50 w-fit">
            {TAGS.map(tag => (
                <button
                    key={tag}
                    onClick={() => onFilterChange(tag)}
                    className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all ${
                        activeFilter === tag 
                        ? 'bg-ink text-card shadow-sm' 
                        : 'text-muted hover:text-ink hover:bg-border/30'
                    }`}
                >
                    {tag}
                </button>
            ))}
        </div>
    );
};
