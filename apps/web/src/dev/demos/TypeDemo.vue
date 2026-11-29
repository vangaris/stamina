<script setup lang="ts">
// The type roles, in both languages: Greek falls back to the device's font.
</script>

<template>
  <div class="flex flex-col gap-4">
    <div lang="en">
      <p class="type-kicker text-text-muted" data-testid="kicker-en">Today’s session</p>
      <p class="type-title" data-testid="title-en">Your first four weeks are ready.</p>
      <p class="type-heading">Lower body strength</p>
    </div>
    <div lang="el">
      <p class="type-kicker text-text-muted" data-testid="kicker-el">Προπόνηση σήμερα</p>
      <p class="type-title" data-testid="title-el">Οι πρώτες τέσσερις εβδομάδες είναι έτοιμες.</p>
      <p class="type-heading">Ενδυνάμωση κάτω μέρους του σώματος</p>
    </div>
  </div>
</template>
