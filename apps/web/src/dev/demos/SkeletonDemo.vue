<script setup lang="ts">
import { Card } from '@stamina/ui-card';
import { Skeleton } from '@stamina/ui-skeleton';
</script>

<template>
  <div class="flex flex-col gap-3">
    <Card>
      <Skeleton label="Loading your meals" />
    </Card>
    <Card>
      <Skeleton label="Loading your Sessions" :lines="5" />
    </Card>
  </div>
</template>
