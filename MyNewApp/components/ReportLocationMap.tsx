/**
 * TypeScript barrel: Metro still resolves `ReportLocationMap.native.tsx` / `.web.tsx`
 * ahead of this file, so the native maps bundle is not pulled into web.
 */
export type { ReportLocationMapProps, StaffReportLocationMapProps } from './reportLocationGeo';
export { parseReportCoords } from './reportLocationGeo';
export { ReportLocationMap, StaffReportLocationMap } from './ReportLocationMap.native';
