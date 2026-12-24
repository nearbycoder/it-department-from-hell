/* Small, non-graphical native Blood XR client. One record per input sample.
 * The WebAssembly build supplies the expected state and shape of each frame.
 * This is a portability test, never linked into the release in the browser. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include "department.h"
#include "abi.h"

static void check_trap(unsigned frame) {
    if (blood_cdylib_last_trap()) {
        fprintf(stderr, "Blood trap at frame %u: %s\n", frame, blood_last_trap_msg());
        exit(2);
    }
}

int main(int argc, char **argv) {
    if (argc != 2) return 2;
    FILE *stream = fopen(argv[1], "rb");
    if (!stream) { perror("replay"); return 2; }
    blood_thread_enter();
    uint32_t config[CFG_WORDS] = {0};
    const uint64_t h = bxr_boot(config, CFG_WORDS);
    check_trap(0);
    if (config[CFG_VERSION] != VERSION || config[CFG_TARGET_HZ] != 90) return 3;
    size_t ni = (size_t)config[CFG_MAX_INSTANCES] * INSTANCE_STRIDE;
    size_t nd = (size_t)config[CFG_MAX_DRAWS] * DRAW_STRIDE;
    size_t ne = (size_t)config[CFG_MAX_EVENTS] * EVENT_STRIDE;
    float *inst = calloc(ni,sizeof(float));
    uint32_t *draw = calloc(nd,sizeof(uint32_t)), *events = calloc(ne,sizeof(uint32_t));
    if (!inst || !draw || !events) return 4;
    uint32_t output[OUT_WORDS] = {0}, call[4], got[STATE_WORDS], expected[STATE_WORDS];
    const unsigned fields[] = {OUT_DRAWS,OUT_INSTANCES,OUT_EVENTS,OUT_MESH_COUNT,OUT_TRIANGLES};
    float input[IN_WORDS], env[ENV_WORDS] = {0};
    unsigned n = 0;
    uint32_t images[5];
    while (fread(call,sizeof call,1,stream) == 1) {
        if (!fread(input,sizeof input,1,stream) || !fread(expected,sizeof expected,1,stream) ||
            !fread(images,sizeof images,1,stream)) return 5;
        if (call[0] != UINT32_MAX) bxr_act(h,call[0],call[1],call[2],call[3]);
        check_trap(n);
        bxr_frame(h,input,IN_WORDS,output,OUT_WORDS,inst,ni,draw,nd,events,ne,env,ENV_WORDS);
        check_trap(n);
        bxr_state(h,got,STATE_WORDS);
        check_trap(n);
        for (unsigned i=0;i<STATE_WORDS;i++) if (got[i] != expected[i]) {
            fprintf(stderr,"Frame %u, state word %u: native %u, WebAssembly %u\n",n,i,got[i],expected[i]);
            return 6;
        }
        for (unsigned i=0;i<5;i++) if (output[fields[i]] != images[i]) {
            fprintf(stderr,"Frame %u, render field %u: native %u, WebAssembly %u\n",n,fields[i],output[fields[i]],images[i]);
            return 7;
        }
        n++;
    }
    if (!feof(stream) || n == 0) return 8;
    bxr_free(h);
    check_trap(n);
    blood_thread_leave();
    free(inst);
    free(draw);
    free(events);
    fclose(stream);
    printf("Native replay agrees with WebAssembly for %u frames (%u state words, 5 render counters each).\n",n,STATE_WORDS);
    return 0;
}
