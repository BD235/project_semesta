import { Delete, Sparkles } from 'lucide-react';
import { formatRupiah, parseRupiahBigInt } from '@/shared/utils/currency';

interface QuickNumpadProps {
  value: string;
  onChange: (nextValue: string) => void;
  suggestions?: Array<{ id: string; name: string }>;
  selectedCategoryId?: string;
  onSelectCategory?: (categoryId: string) => void;
}

const PRESET_AMOUNTS = [
  { label: '+15rb', value: '15000' },
  { label: '+25rb', value: '25000' },
  { label: '+50rb', value: '50000' },
  { label: '+100rb', value: '100000' },
];

const KEYPAD_KEYS = [
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  'C',
  '0',
  '000',
];

/**
 * Keypad Angka Cepat (<10 Detik) sesuai docs/07_Alur_Pengguna.md:
 * [Tap Tombol +] -> [Input Nominal Numpad] -> [Pilih Kategori] -> [Pilih Dompet] -> [Tap Simpan]
 */
export function QuickNumpad({
  value,
  onChange,
  suggestions = [],
  selectedCategoryId,
  onSelectCategory,
}: QuickNumpadProps) {
  const numericBigInt = parseRupiahBigInt(value || '0');

  const handleKeyPress = (key: string) => {
    if (key === 'C') {
      onChange('');
      return;
    }
    const cleanCurrent = (value || '').replace(/^0+/, '');
    const next = `${cleanCurrent}${key}`.replace(/^0+/, '');
    if (next.length <= 12) {
      onChange(next || '0');
    }
  };

  const handleBackspace = () => {
    const current = value || '';
    onChange(current.slice(0, -1));
  };

  const handlePresetAdd = (addStr: string) => {
    const nextBigInt = numericBigInt + parseRupiahBigInt(addStr);
    onChange(nextBigInt.toString());
  };

  return (
    <div className="space-y-2.5">
      <div className="space-y-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-zinc-500 uppercase">
            Pratinjau Nominal:
          </span>
          <span className="font-mono text-base font-extrabold text-emerald-700 tabular-nums">
            {formatRupiah(numericBigInt)}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => handlePresetAdd(preset.value)}
              className="cursor-pointer rounded-lg border border-emerald-200 bg-emerald-50/80 py-1 font-mono text-[11px] font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
          {KEYPAD_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKeyPress(key)}
              className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs font-bold transition ${
                key === 'C'
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-zinc-200 bg-white text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {key}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit terakhir"
            className="col-span-4 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-white py-1.5 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100"
          >
            <Delete className="h-3.5 w-3.5" />
            Hapus Digit (Backspace)
          </button>
        </div>
      </div>

      {suggestions.length > 0 && onSelectCategory && (
        <div>
          <span className="mb-1.5 flex items-center gap-1 text-[11px] font-semibold text-zinc-500">
            <Sparkles className="h-3 w-3 text-amber-500" />
            Smart Suggestion Kategori Teratas:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  selectedCategoryId === cat.id
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
