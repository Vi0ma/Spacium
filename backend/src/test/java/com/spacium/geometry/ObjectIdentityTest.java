package com.spacium.geometry;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.spacium.geometry.Geometry.*;
import com.spacium.optimization.domain.*;
import com.spacium.optimization.domain.PackingModel.*;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

class ObjectIdentityTest {
    Box box(String name,String ref,String notes,boolean locked) {
        return new Box(UUID.randomUUID(),name,"BOX-40",new Size(600,400,300),1000,EnumSet.allOf(Orientation.class),true,false,Orientation.XYZ,new Position(0,0,0),locked,false,ref,notes);
    }
    @Test void legacyJsonDefaultsMetadataWithoutChangingIdentity() throws Exception {
        var json=new ObjectMapper();Box original=box("Legacy","","",false);
        var node=json.valueToTree(original);((com.fasterxml.jackson.databind.node.ObjectNode)node).remove(List.of("instanceReference","description"));
        assertThat(json.treeToValue(node,Box.class)).isEqualTo(original);
        assertThat(box("Null",null,null,false).description()).isEmpty();
    }
    @Test void placedLockedAndRejectedCopiesPreserveAllIdentityFields() {
        var a=box("Package for my grandmother","2446","Personal gift shipment",true);
        var b=box("Important documents","2447","Administrative documents",false);
        var oversized=new Box(UUID.randomUUID(),"Unplaced package","BOX-40",new Size(2000,2000,2000),1000,Set.of(Orientation.XYZ),true,false,Orientation.XYZ,new Position(0,0,0),false,false,"2448","Keep this note");
        var result=new ExtremePointPacker().pack(new Space(new Size(1200,1000,1000),100000),List.of(a,b,oversized));
        assertThat(result.validation().valid()).isTrue();assertThat(result.placements()).contains(a);
        var moved=result.placements().stream().filter(x->x.id().equals(b.id())).findFirst().orElseThrow();
        assertThat(moved.name()).isEqualTo(b.name());assertThat(moved.instanceReference()).isEqualTo("2447");assertThat(moved.description()).isEqualTo(b.description());
        assertThat(result.unplaced().getFirst().object()).isEqualTo(oversized.asUnplaced());
        assertThat(oversized.asUnplaced().instanceReference()).isEqualTo("2448");assertThat(oversized.asUnplaced().description()).isEqualTo("Keep this note");
    }
    @Test void batchExpansionKeepsMetadataWithDistinctIds() {
        var source=box("Shipment","TRACK-1","Batch note",false);
        var expanded=new ExtremePointPacker().expand(List.of(),List.of(new Batch(source,3)));
        assertThat(expanded).extracting(Box::id).doesNotHaveDuplicates();assertThat(expanded).allSatisfy(b->{assertThat(b.name()).isEqualTo(source.name());assertThat(b.instanceReference()).isEqualTo(source.instanceReference());assertThat(b.description()).isEqualTo(source.description());});
    }
    @Test void validatorRejectsMetadataLossAndDefinitionLengthsAreBounded() {
        var original=box("Shipment","2446","Private note",false);
        var lost=new Box(original.id(),original.name(),original.sku(),original.size(),original.weightGrams(),original.allowedOrientations(),true,false,original.orientation(),original.position());
        var space=new Space(new Size(1200,1000,1000),100000);
        assertThat(new SolutionValidator().validate(space,List.of(original),List.of(lost),List.of()).valid()).isFalse();
        assertThat(Geometry.validateDefinitions(space,List.of(box("Long","a".repeat(81),"b".repeat(2001),false)))).isNotEmpty();
    }
}
