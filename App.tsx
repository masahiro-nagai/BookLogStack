import React, { useState, useEffect, useMemo } from 'react';
import { Book, Insight, BookStatus } from './types';
import BookCard from './components/BookCard';
import InsightTimeline from './components/InsightTimeline';
import { generateBookSummary, generateInsightReflection, suggestTags, identifyBookFromUrl } from './services/geminiService';
import { Plus, Search, Book as BookIcon, LayoutGrid, ArrowLeft, Send, Sparkles, Loader2, Library, X, ChevronRight, Link as LinkIcon, Download, Folder, Filter, Image as ImageIcon } from 'lucide-react';

// Utility for generating random consistent colors
const getColorForString = (str: string) => {
  const colors = [
    'bg-gradient-to-br from-red-400 to-orange-500',
    'bg-gradient-to-br from-amber-400 to-yellow-500',
    'bg-gradient-to-br from-lime-400 to-green-500',
    'bg-gradient-to-br from-emerald-400 to-teal-500',
    'bg-gradient-to-br from-cyan-400 to-sky-500',
    'bg-gradient-to-br from-blue-400 to-indigo-500',
    'bg-gradient-to-br from-violet-400 to-purple-500',
    'bg-gradient-to-br from-fuchsia-400 to-pink-500',
    'bg-gradient-to-br from-rose-400 to-red-500',
    'bg-gradient-to-br from-slate-400 to-slate-600'
  ];
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

const App: React.FC = () => {
  // State
  const [books, setBooks] = useState<Book[]>(() => {
    const saved = localStorage.getItem('chiken_books');
    return saved ? JSON.parse(saved) : [];
  });
  const [insights, setInsights] = useState<Insight[]>(() => {
    const saved = localStorage.getItem('chiken_insights');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [view, setView] = useState<'library' | 'book-detail'>('library');
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  
  // New Book Modal State
  const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookCategory, setNewBookCategory] = useState('');
  const [newBookCoverUrl, setNewBookCoverUrl] = useState('');
  const [isAddingBook, setIsAddingBook] = useState(false);
  
  // URL Import State
  const [amazonUrl, setAmazonUrl] = useState('');
  const [isUrlLoading, setIsUrlLoading] = useState(false);

  // New Insight State
  const [newInsightContent, setNewInsightContent] = useState('');
  const [newInsightPage, setNewInsightPage] = useState('');
  const [isSubmittingInsight, setIsSubmittingInsight] = useState(false);
  const [useAIForInsight, setUseAIForInsight] = useState(true);

  // Filter
  const [filterStatus, setFilterStatus] = useState<BookStatus | 'all'>('all');
  const [filterCategory, setFilterCategory] = useState<string | null>(null);

  // Effects
  useEffect(() => {
    localStorage.setItem('chiken_books', JSON.stringify(books));
  }, [books]);

  useEffect(() => {
    localStorage.setItem('chiken_insights', JSON.stringify(insights));
  }, [insights]);

  // Derived State
  const selectedBook = useMemo(() => books.find(b => b.id === selectedBookId), [books, selectedBookId]);
  const currentBookInsights = useMemo(() => 
    insights.filter(i => i.bookId === selectedBookId).sort((a, b) => b.createdAt - a.createdAt), 
  [insights, selectedBookId]);

  const uniqueCategories = useMemo(() => {
    const cats = new Set<string>();
    books.forEach(b => {
      if (b.category) {
        // Split by comma and trim whitespace
        b.category.split(',').forEach(c => {
          const trimmed = c.trim();
          if (trimmed) cats.add(trimmed);
        });
      }
    });
    return Array.from(cats).sort();
  }, [books]);

  const filteredBooks = useMemo(() => {
    let result = books;
    if (filterStatus !== 'all') {
      result = result.filter(b => b.status === filterStatus);
    }
    if (filterCategory) {
      result = result.filter(b => {
        if (!b.category) return false;
        // Check if any of the book's categories match the filter
        const bookCats = b.category.split(',').map(c => c.trim());
        return bookCats.includes(filterCategory);
      });
    }
    return result;
  }, [books, filterStatus, filterCategory]);

  // Handlers
  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim()) return;

    setIsAddingBook(true);
    let summary = '';
    try {
      summary = await generateBookSummary(newBookTitle, newBookAuthor);
    } catch (err) {
      console.error(err);
    }

    const newBook: Book = {
      id: crypto.randomUUID(),
      title: newBookTitle,
      author: newBookAuthor,
      coverColor: getColorForString(newBookTitle),
      coverUrl: newBookCoverUrl.trim() || undefined,
      status: 'reading', // Default
      category: newBookCategory.trim() || undefined,
      addedAt: Date.now(),
      summary
    };

    setBooks(prev => [newBook, ...prev]);
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookCategory('');
    setNewBookCoverUrl('');
    setAmazonUrl('');
    setIsAddBookModalOpen(false);
    setIsAddingBook(false);
  };

  const handleUrlLookup = async () => {
    if (!amazonUrl.trim()) return;
    
    setIsUrlLoading(true);
    try {
      const info = await identifyBookFromUrl(amazonUrl);
      if (info) {
        setNewBookTitle(info.title);
        setNewBookAuthor(info.author);
        // Join array back to comma separated string for the input field
        setNewBookCategory(info.categories ? info.categories.join(', ') : '');
        
        // Image logic: Prefer Google Books API via ISBN if available for reliability
        if (info.isbn) {
          const cleanIsbn = info.isbn.replace(/[^0-9]/g, '');
          // Use Google Books Thumbnail API (unauthenticated)
          setNewBookCoverUrl(`https://books.google.com/books/content?vid=isbn${cleanIsbn}&printsec=frontcover&img=1&zoom=1`);
        } else if (info.coverUrl) {
          setNewBookCoverUrl(info.coverUrl);
        }
      } else {
        alert("書籍情報が見つかりませんでした。URLを確認してください。");
      }
    } catch (e) {
      console.error(e);
      alert("情報の取得中にエラーが発生しました。");
    } finally {
      setIsUrlLoading(false);
    }
  };

  const handleAddInsight = async () => {
    if (!newInsightContent.trim() || !selectedBook) return;
    
    setIsSubmittingInsight(true);
    let reflection = undefined;
    let tags: string[] = [];

    // Parallel AI Tasks
    if (useAIForInsight) {
      const [reflectionRes, tagsRes] = await Promise.all([
        generateInsightReflection(newInsightContent, selectedBook.title, selectedBook.author),
        suggestTags(newInsightContent)
      ]);
      reflection = reflectionRes;
      tags = tagsRes;
    }

    const newInsight: Insight = {
      id: crypto.randomUUID(),
      bookId: selectedBook.id,
      content: newInsightContent,
      pageNumber: newInsightPage,
      createdAt: Date.now(),
      tags,
      aiReflection: reflection
    };

    setInsights(prev => [newInsight, ...prev]);
    setNewInsightContent('');
    setNewInsightPage('');
    setIsSubmittingInsight(false);
  };

  const handleDeleteInsight = (id: string) => {
    setInsights(prev => prev.filter(i => i.id !== id));
  };

  const handleUpdateBookStatus = (status: BookStatus) => {
    if (!selectedBook) return;
    setBooks(prev => prev.map(b => b.id === selectedBook.id ? { ...b, status } : b));
  };

  const closeAddBookModal = () => {
    setIsAddBookModalOpen(false);
    setAmazonUrl('');
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookCategory('');
    setNewBookCoverUrl('');
  };

  const resetFilters = () => {
    setFilterStatus('all');
    setFilterCategory(null);
    setView('library');
    setSelectedBookId(null);
  };

  // Render Methods

  const renderSidebar = () => (
    <div className="w-64 bg-white border-r border-slate-200 h-screen fixed left-0 top-0 hidden md:flex flex-col z-20">
      <div className="p-6 border-b border-slate-100 flex items-center gap-3">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
            知
        </div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Chiken</h1>
      </div>
      
      <div className="p-4 flex-1 overflow-y-auto">
        <nav className="space-y-1">
          <button 
            onClick={resetFilters}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${view === 'library' && filterStatus === 'all' && !filterCategory ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'}`}
          >
            <Library className="w-5 h-5" />
            ライブラリ（すべて）
          </button>
        </nav>

        <div className="mt-8">
           <h3 className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">ステータス</h3>
           <div className="space-y-1">
              {(['reading', 'finished', 'toread'] as const).map(status => (
                <button
                  key={status}
                  onClick={() => { setView('library'); setFilterStatus(status); setSelectedBookId(null); }}
                  className={`w-full flex items-center justify-between px-4 py-2 text-sm rounded-lg transition-colors ${filterStatus === status && view === 'library' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <span className="capitalize">
                    {status === 'reading' && '読書中'}
                    {status === 'finished' && '読了'}
                    {status === 'toread' && '積読'}
                  </span>
                  <span className="bg-slate-100 text-slate-500 py-0.5 px-2 rounded-full text-xs">
                    {books.filter(b => b.status === status).length}
                  </span>
                </button>
              ))}
           </div>
        </div>

        {uniqueCategories.length > 0 && (
          <div className="mt-8">
             <div className="flex items-center justify-between px-4 mb-2">
                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">カテゴリー</h3>
                {filterCategory && (
                  <button onClick={() => setFilterCategory(null)} className="text-[10px] text-blue-500 hover:underline">
                    クリア
                  </button>
                )}
             </div>
             <div className="space-y-1">
                {uniqueCategories.map(cat => {
                   // Calculate count for this specific category tag
                   const count = books.filter(b => b.category && b.category.split(',').map(c => c.trim()).includes(cat)).length;
                   
                   return (
                    <button
                      key={cat}
                      onClick={() => { setView('library'); setFilterCategory(cat); setSelectedBookId(null); }}
                      className={`w-full flex items-center justify-between px-4 py-2 text-sm rounded-lg transition-colors ${filterCategory === cat && view === 'library' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-500 hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center gap-2">
                        <Folder className="w-4 h-4 opacity-70" />
                        <span className="truncate max-w-[120px]">{cat}</span>
                      </div>
                      <span className="bg-slate-100 text-slate-500 py-0.5 px-2 rounded-full text-xs">
                        {count}
                      </span>
                    </button>
                  );
                })}
             </div>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-slate-100">
         <button 
            onClick={() => setIsAddBookModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-lg transition-colors font-medium text-sm shadow-lg shadow-slate-200"
         >
           <Plus className="w-4 h-4" />
           本を追加
         </button>
      </div>
    </div>
  );

  const renderLibrary = () => (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="flex items-end justify-between mb-8">
        <div>
           <h2 className="text-2xl font-bold text-slate-800 mb-2">
             {filterCategory ? `${filterCategory} の本` : 'あなたの本棚'}
           </h2>
           <p className="text-slate-500">
             {filterCategory ? 'カテゴリで絞り込み中' : '読書記録と学びをここに蓄積しましょう。'}
           </p>
        </div>
        <div className="md:hidden">
          <button 
             onClick={() => setIsAddBookModalOpen(true)}
             className="bg-slate-900 text-white p-3 rounded-full shadow-lg"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {books.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-100 shadow-sm">
           <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookIcon className="w-10 h-10" />
           </div>
           <h3 className="text-lg font-bold text-slate-800 mb-2">まだ本がありません</h3>
           <p className="text-slate-500 mb-6 max-w-sm mx-auto">最初の1冊を追加して、知見の蓄積を始めましょう。</p>
           <button 
              onClick={() => setIsAddBookModalOpen(true)}
              className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
           >
              本を追加する
           </button>
        </div>
      ) : filteredBooks.length === 0 ? (
         <div className="text-center py-20 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
            <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mx-auto mb-3">
              <Filter className="w-5 h-5 text-slate-400" />
            </div>
            <h3 className="text-slate-600 font-medium">条件に一致する本がありません</h3>
            <button onClick={resetFilters} className="mt-2 text-blue-500 text-sm hover:underline">フィルターを解除</button>
         </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {filteredBooks.map(book => (
            <BookCard 
              key={book.id} 
              book={book} 
              onClick={(id) => { setSelectedBookId(id); setView('book-detail'); }} 
            />
          ))}
        </div>
      )}
    </div>
  );

  const renderBookDetail = () => {
    if (!selectedBook) return null;

    // Split categories for detail view
    const categories = selectedBook.category ? selectedBook.category.split(',').map(c => c.trim()).filter(Boolean) : [];

    return (
      <div className="flex flex-col h-screen md:h-auto overflow-hidden md:overflow-visible bg-white md:bg-transparent">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center p-4 border-b border-slate-100 bg-white sticky top-0 z-20">
          <button onClick={() => setView('library')} className="p-2 -ml-2 mr-2 text-slate-600">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-bold text-slate-800 truncate flex-1">{selectedBook.title}</h2>
        </div>

        <div className="flex flex-col lg:flex-row h-full">
           {/* Sidebar Info (Desktop) / Top Info (Mobile) */}
           <div className="lg:w-80 lg:fixed lg:top-0 lg:bottom-0 lg:left-64 lg:border-r border-slate-200 bg-white overflow-y-auto z-10 p-6 lg:pt-8">
              <div className="hidden lg:block mb-6">
                 <button onClick={() => setView('library')} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors text-sm font-medium">
                    <ArrowLeft className="w-4 h-4" />
                    ライブラリに戻る
                 </button>
              </div>

              <div className={`aspect-[2/3] w-32 lg:w-48 mx-auto rounded-lg shadow-xl mb-6 flex items-center justify-center relative overflow-hidden bg-slate-100`}>
                 {selectedBook.coverUrl ? (
                   <img 
                     src={selectedBook.coverUrl} 
                     alt={selectedBook.title} 
                     className="w-full h-full object-cover"
                   />
                 ) : (
                   <div className={`w-full h-full ${selectedBook.coverColor} flex items-center justify-center p-4`}>
                      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
                      <span className="text-white font-serif font-bold text-lg text-center drop-shadow-md z-10">{selectedBook.title}</span>
                   </div>
                 )}
              </div>

              <div className="text-center lg:text-left">
                <h1 className="text-2xl font-bold text-slate-900 mb-1 leading-tight">{selectedBook.title}</h1>
                <p className="text-slate-500 font-medium mb-2">{selectedBook.author}</p>
                
                {categories.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-center lg:justify-start mb-4">
                    {categories.map((cat, idx) => (
                      <span key={idx} className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 text-xs px-2 py-1 rounded-md">
                        <Folder className="w-3 h-3" />
                        {cat}
                      </span>
                    ))}
                  </div>
                )}
                
                <div className="flex justify-center lg:justify-start gap-2 mb-6 mt-3">
                   {(['reading', 'finished', 'toread'] as const).map(status => (
                      <button
                        key={status}
                        onClick={() => handleUpdateBookStatus(status)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${selectedBook.status === status ? 'bg-slate-900 text-white ring-2 ring-slate-900 ring-offset-2' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                      >
                         {status === 'reading' && '読書中'}
                         {status === 'finished' && '読了'}
                         {status === 'toread' && '積読'}
                      </button>
                   ))}
                </div>

                {selectedBook.summary && (
                  <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left">
                     <div className="flex items-center gap-2 mb-2 text-slate-400 text-xs font-bold uppercase tracking-wider">
                       <Sparkles className="w-3 h-3" />
                       AI Summary
                     </div>
                     <p className="text-sm text-slate-700 leading-relaxed">
                        {selectedBook.summary}
                     </p>
                  </div>
                )}
              </div>
           </div>

           {/* Main Content: Insights */}
           <div className="flex-1 lg:ml-80 p-4 md:p-10 overflow-y-auto">
              
              {/* Add Insight Box */}
              <div className="max-w-2xl mx-auto mb-10 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 transition-shadow">
                 <div className="p-4">
                    <textarea 
                       value={newInsightContent}
                       onChange={(e) => setNewInsightContent(e.target.value)}
                       placeholder="ここに気づきやメモを入力... (Ctrl+Enterで保存)"
                       className="w-full min-h-[100px] outline-none resize-none text-slate-700 placeholder-slate-300"
                       onKeyDown={(e) => { if(e.ctrlKey && e.key === 'Enter') handleAddInsight() }}
                    />
                    <div className="flex items-center gap-4 mt-2">
                       <input 
                          type="text" 
                          placeholder="P.数" 
                          value={newInsightPage}
                          onChange={(e) => setNewInsightPage(e.target.value)}
                          className="w-20 text-sm bg-slate-50 border-none rounded px-2 py-1 outline-none focus:bg-slate-100"
                       />
                       <div className="flex-1"></div>
                       <label className="flex items-center gap-2 cursor-pointer select-none">
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${useAIForInsight ? 'bg-blue-600 border-blue-600' : 'border-slate-300'}`}>
                             {useAIForInsight && <Sparkles className="w-2.5 h-2.5 text-white" />}
                          </div>
                          <input type="checkbox" className="hidden" checked={useAIForInsight} onChange={() => setUseAIForInsight(!useAIForInsight)} />
                          <span className={`text-xs font-medium ${useAIForInsight ? 'text-blue-600' : 'text-slate-400'}`}>AI分析</span>
                       </label>
                    </div>
                 </div>
                 <div className="bg-slate-50 px-4 py-3 flex justify-end border-t border-slate-100">
                    <button 
                       onClick={handleAddInsight}
                       disabled={!newInsightContent.trim() || isSubmittingInsight}
                       className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                       {isSubmittingInsight ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                       記録する
                    </button>
                 </div>
              </div>

              {/* Timeline */}
              <div className="max-w-3xl mx-auto pb-20">
                <div className="flex items-center justify-between mb-8">
                   <h3 className="text-lg font-bold text-slate-800">タイムライン</h3>
                   <span className="text-sm text-slate-500">{currentBookInsights.length}件のメモ</span>
                </div>
                <InsightTimeline insights={currentBookInsights} onDelete={handleDeleteInsight} />
              </div>

           </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans">
       {/* Sidebar for Desktop */}
       {renderSidebar()}
       
       {/* Main Content Area */}
       <main className="md:ml-64 min-h-screen">
         {view === 'library' ? renderLibrary() : renderBookDetail()}
       </main>

       {/* Add Book Modal */}
       {isAddBookModalOpen && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
               <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                     <h3 className="text-xl font-bold text-slate-800">新しい本を追加</h3>
                     <button onClick={closeAddBookModal} className="text-slate-400 hover:text-slate-600">
                        <X className="w-5 h-5" />
                     </button>
                  </div>
                  
                  {/* Amazon Import Section */}
                  <div className="mb-6 bg-slate-50 p-4 rounded-xl border border-slate-100">
                     <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                        <LinkIcon className="w-3 h-3" />
                        Amazon URLから自動入力
                     </label>
                     <div className="flex gap-2">
                        <input 
                           type="text" 
                           value={amazonUrl}
                           onChange={(e) => setAmazonUrl(e.target.value)}
                           placeholder="https://www.amazon.co.jp/..."
                           className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                        <button 
                           onClick={handleUrlLookup}
                           disabled={isUrlLoading || !amazonUrl}
                           className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
                        >
                           {isUrlLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                           読込
                        </button>
                     </div>
                  </div>

                  <div className="relative flex py-2 items-center mb-6">
                      <div className="flex-grow border-t border-slate-100"></div>
                      <span className="flex-shrink-0 mx-4 text-slate-300 text-xs">または手動入力</span>
                      <div className="flex-grow border-t border-slate-100"></div>
                  </div>

                  <form onSubmit={handleAddBook} className="space-y-4">
                     <div className="grid grid-cols-2 gap-4">
                       <div className="col-span-2">
                          <label className="block text-sm font-medium text-slate-700 mb-1">タイトル</label>
                          <input 
                             type="text" 
                             required
                             value={newBookTitle}
                             onChange={(e) => setNewBookTitle(e.target.value)}
                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                             placeholder="本のタイトルを入力"
                          />
                       </div>
                       <div className="col-span-2">
                          <label className="block text-sm font-medium text-slate-700 mb-1">著者</label>
                          <input 
                             type="text" 
                             value={newBookAuthor}
                             onChange={(e) => setNewBookAuthor(e.target.value)}
                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                             placeholder="著者名を入力 (任意)"
                          />
                       </div>
                       <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">カテゴリー</label>
                          <input 
                             type="text" 
                             value={newBookCategory}
                             onChange={(e) => setNewBookCategory(e.target.value)}
                             list="category-suggestions"
                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                             placeholder="ビジネス, 小説 (カンマ区切り)"
                          />
                          <datalist id="category-suggestions">
                             {uniqueCategories.map(cat => <option key={cat} value={cat} />)}
                          </datalist>
                       </div>
                       <div>
                          <label className="block text-sm font-medium text-slate-700 mb-1">表紙画像URL</label>
                          <input 
                             type="text" 
                             value={newBookCoverUrl}
                             onChange={(e) => setNewBookCoverUrl(e.target.value)}
                             className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                             placeholder="https://..."
                          />
                       </div>
                       
                       {/* Image Preview Area */}
                       {newBookCoverUrl && (
                         <div className="col-span-2 mt-2">
                           <p className="text-xs text-slate-500 mb-2">プレビュー:</p>
                           <div className="w-24 h-32 bg-slate-100 rounded-md border border-slate-200 overflow-hidden mx-auto shadow-sm relative group">
                             <img 
                               src={newBookCoverUrl} 
                               alt="Preview" 
                               className="w-full h-full object-cover" 
                               onError={(e) => {
                                 (e.target as HTMLImageElement).style.display = 'none';
                                 (e.target as HTMLImageElement).parentElement?.classList.add('flex', 'items-center', 'justify-center');
                                 (e.target as HTMLImageElement).parentElement?.insertAdjacentHTML('beforeend', '<span class="text-xs text-red-400 font-medium">Load Failed</span>');
                               }}
                             />
                           </div>
                         </div>
                       )}
                     </div>

                     <div className="pt-2">
                        <button 
                           type="submit" 
                           disabled={isAddingBook}
                           className="w-full bg-slate-900 text-white py-3 rounded-lg font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                        >
                           {isAddingBook ? (
                             <>
                               <Loader2 className="w-4 h-4 animate-spin" />
                               AIが情報を整理中...
                             </>
                           ) : (
                             '本棚に追加'
                           )}
                        </button>
                     </div>
                  </form>
               </div>
               <div className="px-6 py-4 bg-slate-50 border-t border-slate-100">
                 <p className="text-xs text-slate-500 flex items-center gap-2">
                   <Sparkles className="w-3 h-3 text-blue-500" />
                   追加時にAIが自動で概要を生成します
                 </p>
               </div>
            </div>
         </div>
       )}
    </div>
  );
};

export default App;
