import { useState, useEffect } from 'react';
import { User, ChevronDown, ChevronUp, Download, Receipt, Settings2, History, ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { generatePrintableDoc, openPrintableWindow, escapeHtml } from '@/lib/pdfReportTemplate';
import { roundWhole } from '@/lib/monthCalculations';
import { useLanguage } from '@/lib/i18n';
import { useUiTheme, getBrandLogoSrc } from '@/lib/uiTheme';

interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  type: 'expense' | 'deposit';
}

interface AccountProps {
  name: string;
  expenses: Record<string, number>;
  paid: number;
  manualAdjustment: number;
  showAllAccounts?: boolean;
  hostelName?: string;
  isManager?: boolean;
  transactions?: Transaction[];
  onManualAdjustment: (amount: number) => void;
}

export function IndividualAccount({
  name,
  expenses,
  paid,
  manualAdjustment,
  showAllAccounts = false,
  hostelName = 'AREA 51',
  isManager = false,
  transactions = [],
  onManualAdjustment,
}: AccountProps) {
  const { tr, n, lang } = useLanguage();
  const { uiVersion } = useUiTheme();
  const [adjustAmount, setAdjustAmount] = useState('');
  const [showAdjustment, setShowAdjustment] = useState(false);
  const [isLocalExpanded, setIsLocalExpanded] = useState(false);
  const [showTransactions, setShowTransactions] = useState(false);

  useEffect(() => {
    setIsLocalExpanded(showAllAccounts);
    if (!showAllAccounts) {
      setShowAdjustment(false);
      setShowTransactions(false);
    }
  }, [showAllAccounts]);

  const totalExpenses = roundWhole(Object.values(expenses).reduce((sum, val) => sum + (val || 0), 0));
  const roundedManualAdjustment = roundWhole(manualAdjustment);
  const roundedPaid = roundWhole(paid);
  const totalDue = roundWhole(totalExpenses + roundedManualAdjustment - roundedPaid);
  const isExpanded = isLocalExpanded || showAllAccounts;

  const handleAddAdjustment = () => {
    const amount = parseFloat(adjustAmount);
    if (!isNaN(amount) && amount !== 0) {
      onManualAdjustment(amount);
      setAdjustAmount('');
      setShowAdjustment(false);
    }
  };

  const handleDownloadReceipt = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const date = n(new Date().toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }));
    const time = n(new Date().toLocaleTimeString(lang === 'bn' ? 'bn-BD' : 'en-US', { hour: '2-digit', minute: '2-digit' }));

    const expenseRows = Object.entries(expenses)
      .map(
        ([cat, amt]) =>
          `<div style="display:flex; justify-content:space-between; margin-bottom:10px; font-size:13px;"><span style="color:#64748b;">${escapeHtml(cat)}</span><span style="font-family:monospace; font-size:14px; font-weight:700;">৳${n(roundWhole(amt))}</span></div>`
      )
      .join('');

    const contentHtml = `
      <div style="max-width: 440px; margin: 0 auto; background: #ffffff; padding: 24px; border-radius: 16px; border: 1px solid #e2e8f0;">
        <div style="text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 16px; margin-bottom: 20px;">
          <img src="${window.location.origin}${getBrandLogoSrc(uiVersion, false)}" style="width: 48px; height: auto; display: block; margin: 0 auto 10px auto;" />
          <h1 style="font-size: 20px; font-weight: 800; margin: 0 0 4px 0;">${escapeHtml(hostelName)}</h1>
          <p style="font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1px; margin: 0;">${tr('Account Statement', 'হিসাব বিবরণী')}</p>
          <p style="font-size: 11px; color: #94a3b8; margin: 4px 0 0 0;">${escapeHtml(date)} • ${escapeHtml(time)}</p>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:18px; padding-bottom:10px; border-bottom:1px solid #f1f5f9;">
          <span style="font-weight: 700; color: #64748b; font-size: 12px; text-transform: uppercase;">${tr('Member Name', 'সদস্যের নাম')}</span>
          <span style="font-size: 15px; font-weight: 800; text-transform: capitalize; color: #0f172a;">${escapeHtml(name)}</span>
        </div>

        ${expenseRows}

        ${roundedManualAdjustment !== 0 ? `
          <div style="display:flex; justify-content:space-between; margin-bottom:10px; font-size:13px;">
            <span style="color:#64748b;">${tr('Manual Adjustment', 'হাতে সমন্বয়')}</span>
            <span style="font-family:monospace; font-size:14px; font-weight:700;">৳${n(roundedManualAdjustment)}</span>
          </div>
        ` : ''}

        <div style="border-top: 1px solid #e2e8f0; margin: 16px 0;"></div>

        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:13px;">
          <span style="font-weight: 700; color: #475569;">${tr('Total Bill', 'মোট বিল')}</span>
          <span style="font-family:monospace; font-size:15px; font-weight:700;">৳${n(totalExpenses)}</span>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:12px; font-size:13px; color: #16a34a;">
          <span style="font-weight: 700;">${tr('Paid / Deposited', 'পরিশোধিত / জমা')}</span>
          <span style="font-family:monospace; font-size:15px; font-weight:700;">- ৳${n(roundedPaid)}</span>
        </div>

        <div style="border-top: 2px dashed #cbd5e1; margin: 16px 0;"></div>

        <div style="display:flex; justify-content:space-between; align-items:center; font-weight:800; font-size:16px;">
          <span>${tr('FINAL BALANCE', 'চূড়ান্ত ব্যালেন্স')}</span>
          <span style="color: ${totalDue > 0 ? '#dc2626' : totalDue < 0 ? '#16a34a' : '#475569'}; font-size: 18px; font-family: monospace;">৳${n(Math.abs(totalDue))}</span>
        </div>

        <div style="display:block; padding:8px; border-radius:10px; font-size:12px; font-weight:800; text-align:center; margin-top:20px; text-transform:uppercase; background: ${totalDue > 0 ? '#fee2e2' : totalDue < 0 ? '#dcfce7' : '#f1f5f9'}; color: ${totalDue > 0 ? '#dc2626' : totalDue < 0 ? '#16a34a' : '#64748b'}; border: 1px solid ${totalDue > 0 ? '#fca5a5' : totalDue < 0 ? '#86efac' : '#e2e8f0'};">
          ${totalDue > 0 ? tr('PAYMENT DUE', 'বাকি আছে') : totalDue < 0 ? tr('ACCOUNT IN CREDIT', 'জমা রয়েছে') : tr('SETTLED', 'পরিশোধিত')}
        </div>
      </div>
    `;

    const html = generatePrintableDoc({
      defaultFilename: `Receipt_${name.replace(/\s+/g, '_')}`,
      contentHtml
    });

    openPrintableWindow(html);
  };

  return (
    <div className="group relative border-b border-[#d6d6d6] last:border-b-0 transition-all duration-200">
      <div
        onClick={() => !showAllAccounts && setIsLocalExpanded(!isLocalExpanded)}
        className={`px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors ${
          isExpanded ? 'bg-black/5' : 'hover:bg-black/5'
        }`}
      >
        {/* Name and Balance */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="bg-[#2b2b2b] h-8 w-8 rounded-full text-white font-sf-bold text-xs shrink-0 flex items-center justify-center">
            {name.charAt(0)}
          </div>
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <h3 className="font-sf-bold text-sm text-[#141414] capitalize truncate">{name}</h3>
            {totalDue > 0 ? (
              <span className="font-sf-bold text-[11px] text-red-600 bg-red-100/80 ui-neg-pill px-2 py-0.5 rounded-md whitespace-nowrap inline-flex items-center gap-1">
                <ArrowDownRight size={12} strokeWidth={2.5} />
                ৳{n(totalDue.toFixed(0))}
              </span>
            ) : totalDue < 0 ? (
              <span className="font-sf-bold text-[11px] text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md whitespace-nowrap inline-flex items-center gap-1">
                <ArrowUpRight size={12} strokeWidth={2.5} />
                ৳{n(Math.abs(totalDue).toFixed(0))}
              </span>
            ) : (
              <span className="font-sf-bold text-[10px] text-[#626262] bg-[#dedfd9] px-2 py-0.5 rounded-md whitespace-nowrap">
                {tr('SETTLED', 'পরিশোধিত')}
              </span>
            )}
          </div>
        </div>

        {/* Right side: Download Icon and Drop Icon in 1 line inline */}
        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={handleDownloadReceipt}
            className="p-1.5 text-[#626262] hover:text-red-600 hover:bg-black/5 rounded-full transition-colors cursor-pointer"
            title={tr('Download Statement', 'বিবরণী ডাউনলোড')}
          >
            <Download size={16} />
          </button>
          {!showAllAccounts && (
            <button
              onClick={() => setIsLocalExpanded(!isLocalExpanded)}
              className="p-1.5 text-[#626262] hover:text-[#141414] hover:bg-black/5 rounded-full transition-colors cursor-pointer"
              title={isExpanded ? tr('Collapse', 'সংকুচিত করুন') : tr('Expand', 'বিস্তারিত দেখুন')}
            >
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          )}
        </div>
      </div>

      <div
        className={`transition-all duration-300 ease-in-out overflow-hidden ${
          isExpanded ? 'max-h-[1500px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="p-4 md:p-5 space-y-4">
          {isManager && (
            <div className="flex justify-end">
              <button
                onClick={() => setShowAdjustment(!showAdjustment)}
                className={`flex items-center gap-1.5 font-sf-semibold text-[10px] uppercase tracking-wider px-3 py-1.5 rounded-[30px] transition-colors border ${
                  showAdjustment
                    ? 'bg-red-600 text-white border-red-600 shadow-sm'
                    : 'bg-white text-[#141414] border-[#d6d6d6] hover:bg-slate-50'
                }`}
              >
                <Settings2 size={13} /> {tr('Adjust Balance', 'হিসাব সমন্বয়')}
              </button>
            </div>
          )}

          {showAdjustment && isManager && (
            <div className="p-4 bg-[linear-gradient(113.5deg,#212121_0.77%,#000_100%)] rounded-[16px] text-white">
              <label className="block font-sf-medium text-[10px] text-[#8e8e8e] uppercase mb-2">
                {tr('Apply Manual Adjustment', 'হাতে সমন্বয় যুক্ত করুন')}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value.replace(/(?!^-)[^0-9]/g, ''))}
                  placeholder={tr('Amount (+/- e.g. 100 or -50)', 'টাকা (+/- যেমন: 100 বা -50)')}
                  className="flex-1 px-3 py-2 bg-white/10 border border-white/20 rounded-[10px] font-sf-medium text-xs text-white outline-none focus:border-red-500 placeholder-white/40"
                />
                <button
                  onClick={handleAddAdjustment}
                  className="bg-red-600 text-white px-4 py-2 rounded-[10px] font-sf-semibold text-xs hover:bg-red-700 transition-colors shadow-sm"
                >
                  {tr('Apply', 'প্রয়োগ করুন')}
                </button>
              </div>
            </div>
          )}

          {/* Dynamic Expense Breakdown */}
          <div className="py-2 space-y-1.5 border-t border-[#d6d6d6]">
            <p className="font-sf-bold text-[10px] uppercase text-[#626262] tracking-wider mb-2">
              {tr('Cost Share Breakdown', 'খরচের বিভাজন')}
            </p>
            {Object.entries(expenses).map(([category, amount]) => (
              <div key={category} className="flex justify-between py-1 text-xs font-sf-medium border-b border-[#d6d6d6]/40 last:border-b-0">
                <span className="capitalize text-[#626262]">{category}</span>
                <span className="font-sf-bold text-[#141414]">৳{n(roundWhole(amount))}</span>
              </div>
            ))}
            {roundedManualAdjustment !== 0 && (
              <div className="flex justify-between items-center text-xs pt-1.5 border-t border-dashed border-[#d6d6d6]">
                <span className="text-[#626262] font-sf-semibold">{tr('Manual Adjustment', 'হাতে সমন্বয়')}</span>
                <span
                  className={`font-sf-bold ${
                    roundedManualAdjustment > 0 ? 'text-red-600 ui-neg-text' : 'text-emerald-600'
                  }`}
                >
                  {roundedManualAdjustment > 0 ? '+' : ''}৳{n(roundedManualAdjustment)}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#d6d6d6]">
            <div className="flex justify-between items-center px-1">
              <span className="font-sf-regular text-[10px] text-[#626262] uppercase tracking-wider">
                {tr('Total Generated Bill', 'মোট বিল')}
              </span>
              <span className="font-sf-bold text-sm text-[#141414]">
                ৳{n(totalExpenses)}
              </span>
            </div>
            <div className="flex justify-between items-center px-1">
              <span className="font-sf-semibold text-[10px] text-emerald-700 uppercase tracking-wider">
                {tr('Total Paid / Deposited', 'মোট পরিশোধ / জমা')}
              </span>
              <span className="font-sf-bold text-sm text-emerald-700">
                - ৳{n(roundedPaid)}
              </span>
            </div>
            <div className="flex justify-between items-center px-1 pt-2 border-t border-[#d6d6d6]">
              <span
                className={`font-sf-bold text-[11px] uppercase tracking-wider ${
                  totalDue > 0
                    ? 'text-red-600 ui-neg-text'
                    : totalDue < 0
                    ? 'text-emerald-700'
                    : 'text-[#626262]'
                }`}
              >
                {totalDue > 0 ? tr('Remaining Due', 'বাকি আছে') : totalDue < 0 ? tr('Account Credit', 'অতিরিক্ত জমা') : tr('Balance Settled', 'হিসাব পরিশোধিত')}
              </span>
              <span
                className={`font-sf-bold text-xl ${
                  totalDue > 0
                    ? 'text-red-600 ui-neg-text'
                    : totalDue < 0
                    ? 'text-emerald-700'
                    : 'text-[#141414]'
                }`}
              >
                ৳{n(Math.abs(totalDue))}
              </span>
            </div>
          </div>

          {/* Transactions section */}
          <div className="pt-2 border-t border-[#d6d6d6]">
            <button
              onClick={() => setShowTransactions(!showTransactions)}
              className="w-full flex items-center justify-between p-2.5 bg-white/70 hover:bg-white rounded-[10px] transition-colors border border-[#d6d6d6]"
            >
              <div className="flex items-center gap-2 text-[#626262]">
                <History size={14} />
                <span className="font-sf-semibold text-[10px] uppercase tracking-wider">
                  {tr('Transaction History', 'লেনদেনের ইতিহাস')}
                </span>
              </div>
              {showTransactions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
            {showTransactions && (
              <div className="mt-2 bg-white rounded-[12px] border border-[#d6d6d6] overflow-hidden p-2">
                {transactions.length > 0 ? (
                  transactions.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between p-2 border-b last:border-0 border-[#f0f0f0]"
                    >
                      <div className="flex items-center gap-2">
                        <div
                          className={`p-1.5 rounded-[6px] ${
                            t.type === 'deposit'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-600'
                          }`}
                        >
                          {t.type === 'deposit' ? (
                            <ArrowDownRight size={12} />
                          ) : (
                            <ArrowUpRight size={12} />
                          )}
                        </div>
                        <div>
                          <p className="font-sf-semibold text-xs text-[#141414] leading-tight">
                            {t.description}
                          </p>
                          <p className="font-sf-regular text-[9px] text-[#8e8e8e]">
                            {n(new Date(t.date).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB'))}
                          </p>
                        </div>
                      </div>
                      <p className="font-sf-bold text-xs text-[#141414]">৳{n(roundWhole(t.amount))}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-center font-sf-regular text-xs text-[#8e8e8e] py-3">
                    {tr('No transactions recorded.', 'কোনো লেনদেন পাওয়া যায়নি।')}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}