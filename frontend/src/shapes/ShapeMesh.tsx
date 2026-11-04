import {useEffect,useMemo} from 'react';
import type {Orientation} from '../types';
import type {GeometryDefinition} from './geometry';
import {buildGeometry} from './mesh';
export function useShapeGeometry(shape:GeometryDefinition,orientation:Orientation='XYZ'){
  const signature=JSON.stringify(shape);
  const geometry=useMemo(()=>buildGeometry(shape,orientation),[signature,orientation]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);return geometry;
}
