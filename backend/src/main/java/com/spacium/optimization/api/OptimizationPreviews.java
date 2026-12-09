package com.spacium.optimization.api;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import com.fasterxml.jackson.databind.deser.std.StdScalarDeserializer;
import com.spacium.geometry.Geometry.Box;
import com.spacium.geometry.Geometry.Space;
import com.spacium.optimization.domain.PackingModel.Batch;
import com.spacium.optimization.domain.PackingModel.Result;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.io.IOException;
import java.util.List;

import static com.spacium.optimization.domain.ExtremePointPacker.MAX_PROPOSALS;

/** Wire contracts for the plural preview route. */
public final class OptimizationPreviews {
    private OptimizationPreviews() {}

    public static final class Request {
        @Valid
        private final OptimizationController.Request draft;
        @Min(1) @Max(MAX_PROPOSALS)
        private final int maxProposals;

        // Keep the JSON flat and delegate draft validation to the historical DTO.
        @JsonCreator
        public Request(@JsonProperty("scenario") String scenario, @JsonProperty("space") Space space,
                       @JsonProperty("objects") List<Box> objects, @JsonProperty("batches") List<Batch> batches,
                       @JsonProperty("maxProposals") @JsonDeserialize(using = ProposalCount.class) Integer maxProposals) {
            this.draft = new OptimizationController.Request(scenario, space, objects, batches);
            this.maxProposals = maxProposals == null ? MAX_PROPOSALS : maxProposals;
        }

        OptimizationController.Request draft() { return draft; }
        int maxProposals() { return maxProposals; }
    }

    // Reject numeric strings and booleans locally, including when global Jackson coercion permits them.
    public static final class ProposalCount extends StdScalarDeserializer<Integer> {
        public ProposalCount() { super(Integer.class); }

        @Override
        public Integer deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (!parser.hasToken(JsonToken.VALUE_NUMBER_INT)) {
                return context.reportInputMismatch(Integer.class, "maxProposals must be a JSON integer or null");
            }
            return parser.getIntValue();
        }
    }

    public record Proposal(String id, Result result) {}

    public record Search(int maxCandidatePoints, long maxReferenceEvaluations, long maxAlternativeEvaluations,
                         long maxAlternativeContactOperations, int alternativeAttempts, long alternativeEvaluations,
                         long alternativeContactOperations, boolean alternativeBudgetExhausted) {}

    public record Response(int requestedProposals, int returnedProposals, List<Proposal> proposals, Search search) {}
}
