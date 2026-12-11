import { Pause, Play } from "lucide-react";
import { SymbolSwap } from "./SymbolSwap";

export function PlayPauseSymbol({ playing }: { playing: boolean }) {
  return (
    <SymbolSwap id={playing ? "pause" : "play"}>
      {playing ? (
        <Pause className="h-[26px] w-[26px] fill-current" strokeWidth={0} />
      ) : (
        <Play className="ml-0.5 h-6 w-6 fill-current" strokeWidth={1} />
      )}
    </SymbolSwap>
  );
}
