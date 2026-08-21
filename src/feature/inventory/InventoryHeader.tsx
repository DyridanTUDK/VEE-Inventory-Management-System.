import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, FolderPlus, PackageOpen } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { InventoryItem, InventoryTab } from '../../types';

type InventoryHeaderProps = {
  folders: InventoryTab[];
  items: InventoryItem[];
  activeFolderId: string;
  onSelectFolder: (folderId: string) => void;
  onCreateFolder: () => void;
};

export const InventoryHeader: React.FC<InventoryHeaderProps> = ({
  folders,
  items,
  activeFolderId,
  onSelectFolder,
  onCreateFolder,
}) => {
  const folderStripRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  useEffect(() => {
    const folderStrip = folderStripRef.current;

    if (!folderStrip) {
      return undefined;
    }

    const updateScrollControls = () => {
      setCanScrollLeft(folderStrip.scrollLeft > 4);
      setCanScrollRight(folderStrip.scrollLeft + folderStrip.clientWidth < folderStrip.scrollWidth - 4);
    };

    updateScrollControls();
    folderStrip.addEventListener('scroll', updateScrollControls, { passive: true });
    window.addEventListener('resize', updateScrollControls);

    return () => {
      folderStrip.removeEventListener('scroll', updateScrollControls);
      window.removeEventListener('resize', updateScrollControls);
    };
  }, [folders.length]);

  const scrollFolders = (direction: -1 | 1) => {
    folderStripRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
  };

  return (
    <header className="mx-auto max-w-[1440px] px-4 pb-1 pt-5 sm:px-6 lg:px-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#005AAA]">Inventory control</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.055em] text-[#101820]">Inventory</h1>
          <p className="mt-1 text-sm text-[#526B86]">Track quantities by category or location and record every stock movement.</p>
        </div>
        <Button type="button" onClick={onCreateFolder} className="h-10 shrink-0 px-4 text-xs">
          <FolderPlus className="h-4 w-4" /> New folder
        </Button>
      </div>

      <div className="mt-6 overflow-hidden rounded-md border border-[#D7DEE7] bg-white p-1 shadow-sm">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => scrollFolders(-1)}
            disabled={!canScrollLeft}
            aria-label="Show previous folders"
            className={`h-10 w-8 shrink-0 ${canScrollLeft ? '' : 'opacity-40'}`}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <div ref={folderStripRef} className="no-scrollbar min-w-0 flex-1 overflow-x-auto">
            <div className="flex min-w-max gap-1 p-1">
              {folders.map((folder) => {
                const itemCount = items.filter((item) => item.tabId === folder.id).length;
                const active = folder.id === activeFolderId;

                return (
                  <Button
                    key={folder.id}
                    type="button"
                    variant="ghost"
                    onClick={() => onSelectFolder(folder.id)}
                    className={`h-auto min-w-[174px] justify-start gap-2.5 rounded px-3 py-2.5 text-left ${active ? 'bg-[#EAF3FB] text-[#005AAA] hover:bg-[#EAF3FB]' : 'text-[#526B86] hover:bg-[#F8FAFC]'}`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${active ? 'bg-[#C9DDF0]' : 'bg-[#F2F4F7]'}`}>
                      <PackageOpen className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold">{folder.name}</span>
                      <span className="mt-1 block text-[9px] font-bold uppercase tracking-[0.1em] text-[#98A2B3]">
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </span>
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => scrollFolders(1)}
            disabled={!canScrollRight}
            aria-label="Show more folders"
            className={`h-10 w-8 shrink-0 ${canScrollRight ? '' : 'opacity-40'}`}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
};
