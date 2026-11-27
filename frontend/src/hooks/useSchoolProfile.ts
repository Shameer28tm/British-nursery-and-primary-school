import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../lib/api';
import { PublicSchoolProfile } from '../types/api';

export function useSchoolProfile() {
  return useQuery({
    queryKey: ['public-school-profile'],
    queryFn: () =>
      apiRequest<{ demo_mode: boolean; school: PublicSchoolProfile; verified_knowledge_count: number }>(
        '/public/school-profile',
      ),
  });
}
