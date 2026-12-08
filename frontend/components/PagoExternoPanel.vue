<template>
  <v-card variant="outlined" class="pa-4">
    <div class="d-flex align-center ga-2 mb-2">
      <v-icon icon="mdi-credit-card-outline" />
      <h3 class="text-subtitle-1">Sistema de pagos externo</h3>
    </div>
    <v-chip size="small" color="grey" variant="tonal">Sin integración</v-chip>
    <v-list density="compact" class="mt-2">
      <v-list-item title="ID de transacción" subtitle="—" />
      <v-list-item title="Estado externo" subtitle="—" />
      <v-list-item title="Monto" subtitle="—" />
      <v-list-item title="Fecha" subtitle="—" />
      <v-list-item title="Referencia" subtitle="—" />
    </v-list>
  </v-card>
</template>
