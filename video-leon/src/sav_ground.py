import numpy as np
from lion import noise,ss
def ground_h(x,y): return .10*np.sin(x*.11+1.)*np.sin(y*.09)+.05*np.sin(x*.31+y*.23)+.8*ss(60,220,np.abs(y))*np.sin(x*.02+2)
