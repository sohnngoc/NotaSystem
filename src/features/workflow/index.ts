/**
 * workflow feature module barrel export.
 *
 * Only export what other modules are permitted to consume.
 * Per MODULE_DEPENDENCIES.md: no deep imports into this module's internals.
 */

export * from './types';
export * from './constants';
export * from './services/workflow.service';
