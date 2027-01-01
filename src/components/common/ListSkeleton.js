import React from "react";

export default function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="bg-white rounded-2xl border border-gray-100 p-5 animate-pulse">
          <div className="h-4 w-2/3 bg-gray-100 rounded mb-3" />
          <div className="h-3 w-1/2 bg-gray-100 rounded mb-2" />
          <div className="h-3 w-1/3 bg-gray-100 rounded" />
        </div>
      ))}
    </div>
  );
}
