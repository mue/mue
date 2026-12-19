import { memo } from 'react';
import './skeletons.scss';

function DateSkeleton() {
  return <span className="date">Thursday January 1st</span>;
}

export default memo(DateSkeleton);
