<script setup lang="ts">
import { Tag, TagTone } from '@stamina/ui-tag';
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <Tag :tone="TagTone.Lower">Lower body</Tag>
    <Tag :tone="TagTone.Upper">Upper body</Tag>
    <Tag :tone="TagTone.Recovery">Recovery</Tag>
  </div>
</template>
