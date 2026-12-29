import torch,time
torch.set_num_threads(3)
w=torch.randn(6144,2048).bfloat16()
p=torch.ops.mkldnn._reorder_linear_weight(w,None); print(type(p),p.layout)
for n in (1,3,8,80):
    x=torch.randn(n,2048).bfloat16()
    for ad,f in (('duz',lambda:torch.nn.functional.linear(x,w)),('paket',lambda:torch.ops.mkldnn._linear_pointwise(x,p,None,'none',[],''))):
        f();t=time.time()
        for _ in range(20): y=f()
        print(n,ad,round((time.time()-t)/20*1000,3),'ms')
print((torch.nn.functional.linear(x,w).float()-y.float()).abs().max())
