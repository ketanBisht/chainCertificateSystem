import { useState, useRef, useEffect } from 'react';
import { Filter, ChevronDown, Check } from 'lucide-react';

export const TAGS = ['All', 'Frontend', 'Backend', 'Fullstack', 'Web3', 'DevOps', 'Design', 'Mobile', 'Data Science', 'Other'];

interface TagFilterProps {
    activeFilter: string;
    onFilterChange: (tag: string) => void;
}

export const TagFilter = ({ activeFilter, onFilterChange }: TagFilterProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    return (
        <div className="relative z-20" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold transition-all border ${
                    isOpen || activeFilter !== 'All'
                        ? 'bg-ink text-card border-ink shadow-sm'
                        : 'bg-card/40 text-muted border-border hover:text-ink hover:border-ink/20 hover:bg-card w-fit'
                }`}
            >
                <Filter className="w-4 h-4" />
                {activeFilter === 'All' ? 'Filter by Tag' : `Tag: ${activeFilter}`}
                <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 mt-2 w-56 bg-card border border-border rounded-3xl shadow-xl overflow-hidden py-2 animate-in fade-in slide-in-from-top-2 duration-200 origin-top-left">
                    <div className="max-h-64 overflow-y-auto">
                        {TAGS.map(tag => (
                            <button
                                key={tag}
                                onClick={() => {
                                    onFilterChange(tag);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-5 py-3 text-sm font-bold transition-colors ${
                                    activeFilter === tag 
                                    ? 'bg-amber/20 text-ink' 
                                    : 'text-muted hover:bg-border/30 hover:text-ink'
                                }`}
                            >
                                {tag}
                                {activeFilter === tag && <Check className="w-4 h-4 text-ink" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
