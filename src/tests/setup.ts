import '@testing-library/jest-dom';
import { vietnameseErrorMap } from '@/lib/i18n/vi';
import { z } from 'zod';

// Set Vietnamese Zod error map globally for all tests
z.setErrorMap(vietnameseErrorMap);
