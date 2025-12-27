import React, { useState } from 'react';
import { Insight } from '../types';
import { Sparkles, Tag, Quote, Calendar } from 'lucide-react';

interface InsightTimelineProps {
  insights: Insight[];
  onDelete: (id: string) => void;
}

const InsightTimeline: React.FC<InsightTimelineProps> = ({ insights, onDelete }) => {
  if (insights.length === 0) {
    return (
      <div className="text-center py-12 px-4 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
        <div className="mx-auto w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-sm mb-3">
          <Quote className="w-5 h-5 text-slate-400" />
        </div>
        <h3 className="text-slate-600 font-medium mb-1">まだメモがありません</h3>
        <p className="text-slate-400 text-sm">読書中に気になったことや学びを記録しましょう。</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
      {insights.map((insight) => (
        <div key={insight.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
          
          {/* Timeline Dot */}
          <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-200 group-[.is-active]:bg-blue-500 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
            <Quote className="w-4 h-4 text-white" />
          </div>
          
          {/* Content Card */}
          <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-5 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
            
            {/* Metadata */}
            <div className="flex items-center gap-2 mb-3 text-xs text-slate-400">
               <span className="flex items-center gap-1">
                 <Calendar className="w-3 h-3" />
                 {new Date(insight.createdAt).toLocaleDateString('ja-JP')}
               </span>
               {insight.pageNumber && (
                 <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                   P.{insight.pageNumber}
                 </span>
               )}
            </div>

            {/* Note Content */}
            <div className="prose prose-sm prose-slate mb-4">
              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{insight.content}</p>
            </div>

            {/* Tags */}
            {insight.tags && insight.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {insight.tags.map(tag => (
                  <span key={tag} className="flex items-center gap-1 text-[10px] uppercase font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">
                    <Tag className="w-3 h-3" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* AI Reflection Section */}
            {insight.aiReflection ? (
              <div className="mt-4 pt-4 border-t border-indigo-50 bg-indigo-50/50 -mx-5 -mb-5 p-4 rounded-b-xl">
                 <div className="flex items-center gap-2 mb-2 text-indigo-700 font-bold text-xs">
                   <Sparkles className="w-4 h-4" />
                   AIからのフィードバック
                 </div>
                 <p className="text-sm text-indigo-900/80 leading-relaxed italic">
                   {insight.aiReflection}
                 </p>
              </div>
            ) : (
                <div className="mt-2 text-right">
                     <button 
                        onClick={() => onDelete(insight.id)}
                        className="text-xs text-slate-300 hover:text-red-500 transition-colors"
                     >
                        削除
                     </button>
                </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default InsightTimeline;
