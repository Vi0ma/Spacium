package com.spacium;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.geometry.Geometry.*;
import com.spacium.geometry.ShapeGeometry;
import com.spacium.geometry.ShapeGeometry.Vertex;
import com.spacium.optimization.api.OptimizationController.Request;
import com.spacium.optimization.api.OptimizationPreviews.Response;
import com.spacium.optimization.domain.PackingModel.Result;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static com.spacium.OptimizationApiTest.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** On-demand endpoint measurements, run with -Dtest=OptimizationPreviewBenchmark. */
@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
class OptimizationPreviewBenchmark extends TenantTestSupport {
    private static final int SAMPLES = 3;
    @Autowired ObjectMapper json;

    record Sample(double requestMs, byte[] response) {}
    record Measurement(String workload, int instances, String endpoint, double medianRequestMs,
                       double minRequestMs, double maxRequestMs, List<Double> medianEngineMs,
                       int proposals, long referenceEvaluations, long alternativeEvaluations, long contactOperations,
                       int alternativeAttempts, int referencePlaced, boolean referenceLimited,
                       boolean alternativeBudgetExhausted) {}

    @Test
    void measureBothHttpRoutesWithWarmedRepresentativeDrafts() throws Exception {
        var evidence = Path.of(System.getenv().getOrDefault("PREVIEW_EVIDENCE_DIR","target/preview-evidence"));
        Files.createDirectories(evidence);
        var workloads = new LinkedHashMap<String,Request>();
        workloads.put("small",threeLayouts());
        workloads.put("medium",new Request("CONTAINER",new Space(new Size(1600,600,2600),20000),
            IntStream.rangeClosed(1,100).mapToObj(i -> cargo(i,30 + 20*(i % 8))).toList(),null));
        workloads.put("mixed",new Request("TRUCK",new Space(new Size(500,180,900),20000),mixed(32),null));
        workloads.put("custom",customDraft(mixed(18)));
        workloads.put("limit",new Request("PALLET",new Space(new Size(20000,40,40),50000),
            IntStream.rangeClosed(1,500).mapToObj(i -> cargo(i,40)).toList(),null));
        var measurements = new ArrayList<Measurement>();
        for (var workload : workloads.entrySet()) {
            byte[] payload = json.writeValueAsBytes(workload.getValue());
            call("/preview",payload);
            call("/previews",payload);
            var single = new ArrayList<Sample>();
            var plural = new ArrayList<Sample>();
            for (int i = 0; i < SAMPLES; i++) {
                if (i % 2 == 0) {
                    single.add(call("/preview",payload));
                    plural.add(call("/previews",payload));
                } else {
                    plural.add(call("/previews",payload));
                    single.add(call("/preview",payload));
                }
            }
            measurements.add(measure(workload.getKey(),workload.getValue().objects().size(),"/preview",single));
            measurements.add(measure(workload.getKey(),workload.getValue().objects().size(),"/previews",plural));
            if (workload.getKey().equals("small")) writeExample(evidence,"three-layouts",payload,plural.getFirst().response());
        }
        var empty = new Request("TRUCK",threeLayouts().space(),List.of(),null);
        byte[] emptyBody = json.writeValueAsBytes(empty);
        writeExample(evidence,"empty",emptyBody,call("/previews",emptyBody).response());
        json.writerWithDefaultPrettyPrinter().writeValue(evidence.resolve("benchmark.json").toFile(),measurements);
        measurements.forEach(row -> System.out.println("PREVIEW_BENCHMARK " + row));
    }

    private Sample call(String endpoint, byte[] payload) throws Exception {
        long started = System.nanoTime();
        var result = mvc.perform(post("/api/optimizations" + endpoint).contentType(APPLICATION_JSON).content(payload))
            .andExpect(status().isOk()).andReturn();
        return new Sample((System.nanoTime() - started) / 1_000_000.0,result.getResponse().getContentAsByteArray());
    }

    private Measurement measure(String name, int count, String endpoint, List<Sample> samples) throws Exception {
        double[] times = samples.stream().mapToDouble(Sample::requestMs).sorted().toArray();
        boolean multiple = endpoint.equals("/previews");
        var reference = new ArrayList<Result>();
        var responses = new ArrayList<Response>();
        for (var sample : samples) {
            if (multiple) {
                var response = json.readValue(sample.response(),Response.class);
                assertThat(response.proposals()).allMatch(p -> p.result().validation().valid());
                assertThat(response.search().alternativeEvaluations()).isLessThanOrEqualTo(response.search().maxAlternativeEvaluations());
                assertThat(response.search().alternativeContactOperations()).isLessThanOrEqualTo(response.search().maxAlternativeContactOperations());
                responses.add(response);
                reference.add(response.proposals().getFirst().result());
            } else {
                reference.add(json.readValue(sample.response(),Result.class));
            }
        }
        var first = reference.getFirst();
        assertThat(reference).allMatch(r -> r.validation().valid() && r.evaluatedCandidates() <= 2_000_000);
        int proposals = multiple ? responses.getFirst().returnedProposals() : 1;
        var search = multiple ? responses.getFirst().search() : null;
        if (multiple) {
            assertThat(responses).allMatch(r -> r.returnedProposals() == proposals && r.search().equals(search));
        }
        var engine = IntStream.range(0,proposals).mapToObj(index -> {
            double[] durations = multiple
                ? responses.stream().mapToDouble(r -> r.proposals().get(index).result().executionTimeMs()).sorted().toArray()
                : reference.stream().mapToDouble(Result::executionTimeMs).sorted().toArray();
            return durations[SAMPLES / 2];
        }).toList();
        return new Measurement(name,count,endpoint,times[SAMPLES/2],times[0],times[SAMPLES-1],engine,proposals,
            first.evaluatedCandidates(),multiple ? search.alternativeEvaluations() : 0,
            multiple ? search.alternativeContactOperations() : 0,multiple ? search.alternativeAttempts() : 0,
            first.metrics().placedCount(),first.searchLimited(),multiple && search.alternativeBudgetExhausted());
    }

    private void writeExample(Path evidence, String name, byte[] request, byte[] response) throws Exception {
        var writer = json.writerWithDefaultPrettyPrinter();
        writer.writeValue(evidence.resolve(name + "-request.json").toFile(),json.readTree(request));
        writer.writeValue(evidence.resolve(name + "-response.json").toFile(),json.readTree(response));
    }

    private static List<Box> mixed(int count) {
        return IntStream.rangeClosed(1,count).mapToObj(i -> switch(i % 3) {
            case 0 -> cargo(i,30 + 5*(i % 4));
            case 1 -> com.spacium.geometry.FootprintsTest.object(i,new ShapeGeometry.Cylinder(8 + i % 4,30,16),0,0,0,false);
            default -> com.spacium.geometry.FootprintsTest.object(i,new ShapeGeometry.Prism(
                List.of(new Vertex(0,0),new Vertex(25+i % 3,0),new Vertex(0,20)),25,true),0,0,0,false);
        }).toList();
    }
}
