import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Info, ChevronDown, ChevronUp } from 'lucide-react';
import { ScoreResult } from '@/utils/scoring';
import { getCategoryTheme } from '../utils/getCategoryTheme';

interface ScoreBreakdownProps {
  scoreResult: ScoreResult;
}

export const ScoreBreakdown = React.memo<ScoreBreakdownProps>(function ScoreBreakdown({ scoreResult }) {
  const [visible, setVisible] = useState(false);
  const catColors = getCategoryTheme(scoreResult.category);

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        className="w-full border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50 cursor-pointer hover:bg-zinc-100/40 dark:hover:bg-zinc-800/40 transition"
      >
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-indigo-500" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Desglose de Puntos</h3>
        </div>
        {visible ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
      </button>

      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 space-y-1 text-xs">
              {scoreResult.breakdownItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-1.5 border-b border-zinc-50 dark:border-zinc-900 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg px-2 text-zinc-600 dark:text-zinc-400 transition-colors">
                  <span>{item.label}</span>
                  <span className={`font-bold ${
                    item.points > 0
                      ? 'text-emerald-500 dark:text-emerald-400'
                      : item.points < 0
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-zinc-400 dark:text-zinc-600'
                  }`}>
                    {item.points > 0 ? `+${item.points}` : item.points}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t-2 border-zinc-200 dark:border-zinc-800/80 pt-3 mt-2 px-2 font-bold text-sm text-zinc-800 dark:text-zinc-200">
                <span>Total</span>
                <span style={{ color: catColors.accentHex }} className="text-base font-black">
                  {scoreResult.scoreFinal} pts
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
