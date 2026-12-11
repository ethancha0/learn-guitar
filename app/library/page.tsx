import { PageHeader } from "@/components/ui/PageHeader";
import { ImportSongDialog } from "@/features/library/components/ImportSongDialog";
import { LibrarySongGrid } from "@/features/library/components/LibrarySongGrid";
import { SongCount } from "@/features/library/components/SongCount";

export default function LibraryPage() {
  return (
    <div className="flex flex-col gap-6 md:gap-11">
      <PageHeader
        title="Library"
        subtitle={<SongCount />}
        actions={<ImportSongDialog />}
      />
      <LibrarySongGrid />
    </div>
  );
}
