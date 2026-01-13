import React, { memo } from 'react';

import FilledIcon from '../../assets/icons/water-glass-filled.svg';
import EmptyIcon from '../../assets/icons/water-glass-empty.svg';

type WaterGlassIconProps = {
  filled: boolean;
  size?: number;
};

const WaterGlassIcon = ({ filled, size = 18 }: WaterGlassIconProps) => {
  const Icon = filled ? FilledIcon : EmptyIcon;
  return <Icon width={size} height={size} />;
};

export default memo(WaterGlassIcon);
