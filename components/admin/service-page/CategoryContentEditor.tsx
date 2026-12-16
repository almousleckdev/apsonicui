'use client';

import { T } from '@/components/admin/T';
import React, { useEffect, useState } from 'react';
import { CollapsibleCard } from '@/components/admin/shared/CollapsibleCard';
import { ManualListEditor } from '@/components/admin/service-page/ManualListEditor';
import { VideoListEditor } from '@/components/admin/service-page/VideoListEditor';
import { contentFor, setContentFor } from '@/lib/service-page/category-content';
import type { ServiceCategoryContent, ServiceCategoryContentMap } from '@/lib/types/service-page';
import { categoryService, type CategoryItem } from '@/services/category';

interface CategoryContentEditorProps {
  categoryContent: ServiceCategoryContentMap;
  onChange: (map: ServiceCategoryContentMap) => void;
}

export const CategoryContentEditor: React.FC<CategoryContentEditorProps> = ({ categoryContent, onChange }) => {
  const [categories, setCategories] = useState<CategoryItem[] | null>(null);

  useEffect(() => {
    let active = true;
    categoryService
      .getAdminCategories()
      .then((all) => {
        if (active) setCategories(all.filter((c) => c.parentType === 'two-wheeler' || c.parentType === 'three-wheeler'));
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateContent = (categoryId: number, content: ServiceCategoryContent) => onChange(setContentFor(categoryContent, categoryId, content));

  if (categories === null) {
    return <p className="text-xs text-zinc-400"><T id="servicePage.loading" /></p>;
  }

  if (categories.length === 0) {
    return <p className="text-xs text-zinc-400"><T id="servicePage.categoryContent.noCategories" /></p>;
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-500"><T id="servicePage.categoryContent.subtitle" /></p>
      {categories.map((category) => {
        const content = contentFor(categoryContent, category.id);
        return (
          <CollapsibleCard key={category.id} title={category.nameEn || category.name || category.slug} defaultOpen={false}>
            <div className="space-y-4">
              <ManualListEditor manuals={content.manuals} onChange={(manuals) => updateContent(category.id, { ...content, manuals })} />
              <VideoListEditor videos={content.videos} onChange={(videos) => updateContent(category.id, { ...content, videos })} />
            </div>
          </CollapsibleCard>
        );
      })}
    </div>
  );
};
