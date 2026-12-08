import { GraphQLError, type ValidationRule } from 'graphql';

/** Limits total selected fields in a GraphQL document, including fragments. */
export function queryFieldLimit(maxFields: number): ValidationRule {
  return (context) => {
    let count = 0;
    let reported = false;
    return {
      Field(node) {
        count += 1;
        if (!reported && count > maxFields) {
          reported = true;
          context.reportError(new GraphQLError(`La consulta supera el máximo de ${maxFields} campos`, { nodes: node }));
        }
      },
    };
  };
}
