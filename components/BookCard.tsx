import React from 'react';
import { Book } from '../types';
import { BookOpen, CheckCircle, Clock, Folder } from 'lucide-react';

interface BookCardProps {
  book: Book;
  onClick: (bookId: string) => void;
}

const BookCard: React.FC<BookCardProps> = ({ book, onClick }) => {
  const getStatusIcon = () => {
    switch (book.status) {
      case 'reading':
        return <BookOpen className="w-4 h-4 text-blue-500" />;
      case 'finished':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'toread':
        return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const getStatusText = () => {
    switch (book.status) {
      case 'reading': return '読書中';
      case 'finished': return '読了';
      case 'toread': return '積読';
    }
  };

  // Split comma separated categories
  const categories = book.category ? book.category.split(',').map(c => c.trim()).filter(Boolean) : [];

  return (
    <div 
      onClick={() => onClick(book.id)}
      className="group relative bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden cursor-pointer hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col h-full"
    >
      <div className={`h-40 relative flex items-center justify-center overflow-hidden bg-slate-100`}>
         {book.coverUrl ? (
           <img 
             src={book.coverUrl} 
             alt={book.title} 
             className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
             onError={(e) => {
               // Fallback if image fails to load
               (e.target as HTMLImageElement).style.display = 'none';
               (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
             }}
           />
         ) : null}
         
         {/* Fallback gradient if no image or image error */}
         <div className={`${book.coverUrl ? 'hidden' : ''} absolute inset-0 ${book.coverColor} flex items-center justify-center p-4`}>
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
            <div className="text-white font-serif text-center font-bold text-xl line-clamp-2 drop-shadow-md">
                {book.title}
            </div>
         </div>
      </div>
      
      <div className="p-4 flex-1 flex flex-col">
        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {categories.slice(0, 2).map((cat, i) => (
              <span key={i} className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                {cat}
              </span>
            ))}
            {categories.length > 2 && (
              <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded">
                +{categories.length - 2}
              </span>
            )}
          </div>
        )}

        <h3 className="font-bold text-slate-800 line-clamp-2 mb-1 group-hover:text-blue-600 transition-colors leading-snug">{book.title}</h3>
        <p className="text-sm text-slate-500 mb-3 line-clamp-1">{book.author}</p>
        
        <div className="mt-auto flex items-center justify-between text-xs font-medium text-slate-600">
          <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-full border border-slate-100">
            {getStatusIcon()}
            <span>{getStatusText()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
