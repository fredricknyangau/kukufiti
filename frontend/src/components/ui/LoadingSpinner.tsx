import React from 'react';

interface LoadingSpinnerProps {
  fullScreen?: boolean;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center space-y-4">
      <div className="relative">
        <div className="h-24 w-24 rounded-full border-4 border-primary/30 border-t-primary animate-spin absolute top-0 left-0"></div>
        <img 
          src="/chicken_logo.jpeg" 
          alt="Loading..." 
          className="h-20 w-20 rounded-full object-cover m-2"
        />
      </div>
      <p className="text-primary font-medium animate-pulse">Refreshing data...</p>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
        {content}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-4">
      {content}
    </div>
  );
};

export default LoadingSpinner;
